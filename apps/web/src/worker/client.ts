import type { BuildingType, DistrictId } from "@landlord/shared";
import {
  developmentAvailabilitySchema,
  developmentPlacementCandidatesSchema,
  getDevelopmentAvailabilityRequestSchema,
  getDevelopmentPlacementCandidatesRequestSchema,
  initializeGameRequestSchema,
  loadSnapshotRequestSchema,
  parseCommandId,
  parseBuildingId,
  parseCrewId,
  parseAgentId,
  parseConstructionSiteId,
  parseDevelopmentPlacementId,
  parseDistrictId,
  parseOrganizationId,
  parseParcelId,
  parsePersonId,
  parsePolicyId,
  parseTenantId,
  parseLoanId,
  parseMoney,
  requestIdSchema,
  saveSnapshotRequestSchema,
  setObservedDistrictRequestSchema,
  setRunStateRequestSchema,
  submitCommandRequestSchema,
  viewProjectionV3Schema,
  workerResponseSchema,
  type DevelopmentAvailability,
  type DevelopmentPlacementCandidates,
  type SnapshotV3,
  type IntelKind,
  type ProductCommand,
  type SimulationMetrics,
  type ViewProjectionV3,
  type WorkerRequest,
  type WorkerResponse,
} from "@landlord/shared";

type MessageEventLike = { data: unknown };

export type WorkerPort = {
  postMessage(message: WorkerRequest): void;
  addEventListener(type: "message", listener: (event: MessageEventLike) => void): void;
  removeEventListener?(type: "message", listener: (event: MessageEventLike) => void): void;
  terminate?(): void;
};

type PendingRequest = {
  resolve: (response: WorkerResponse) => void;
  label: string;
};

export type ClientDiagnostic =
  | { kind: "commandAccepted"; label: string }
  | { kind: "commandRejected"; code: string; message: string }
  | { kind: "transportError"; message: string }
  | { kind: "metrics"; metrics: SimulationMetrics };

export type ProjectionDeliveryMetrics = {
  validationMs: number;
  deliveryCallbackMs: number;
};

export type WorkerSchedulerMetrics = {
  tick: number;
  requestedSpeed: number;
  sampleCount: number;
  schedulerDelayMs: { p50: number; p95: number; max: number };
  callbackWorkMs: { p50: number; p95: number; max: number };
  lateIntervals: number;
};

function parseWorkerSchedulerMetrics(raw: unknown): WorkerSchedulerMetrics | null {
  if (!raw || typeof raw !== "object" || !("type" in raw) || raw.type !== "WorkerSchedulerMetrics")
    return null;
  if (!("payload" in raw) || !raw.payload || typeof raw.payload !== "object") return null;
  const payload = raw.payload as Record<string, unknown>;
  const distribution = (value: unknown) => {
    if (!value || typeof value !== "object") return null;
    const fields = value as Record<string, unknown>;
    const { p50, p95, max } = fields;
    if ([p50, p95, max].every((field) => typeof field === "number" && Number.isFinite(field)))
      return { p50: p50 as number, p95: p95 as number, max: max as number };
    return null;
  };
  const schedulerDelayMs = distribution(payload.schedulerDelayMs);
  const callbackWorkMs = distribution(payload.callbackWorkMs);
  if (
    typeof payload.tick !== "number" ||
    !Number.isSafeInteger(payload.tick) ||
    typeof payload.requestedSpeed !== "number" ||
    ![1, 2, 4, 8, 16].includes(payload.requestedSpeed) ||
    typeof payload.sampleCount !== "number" ||
    !Number.isSafeInteger(payload.sampleCount) ||
    payload.sampleCount <= 0 ||
    typeof payload.lateIntervals !== "number" ||
    !Number.isSafeInteger(payload.lateIntervals) ||
    payload.lateIntervals < 0 ||
    !schedulerDelayMs ||
    !callbackWorkMs
  )
    return null;
  return {
    tick: payload.tick,
    requestedSpeed: payload.requestedSpeed,
    sampleCount: payload.sampleCount,
    schedulerDelayMs,
    callbackWorkMs,
    lateIntervals: payload.lateIntervals,
  };
}

export class SimulationWorkerClient {
  private nextRequestNumber = 1;
  private nextCommandNumber = 1;
  private readonly commandSession = globalThis.crypto.randomUUID();
  private readonly pending = new Map<string, PendingRequest>();
  private readonly handleMessageBound = (event: MessageEventLike) => this.handleMessage(event.data);
  private pendingProjectionPayload: unknown = null;
  private projectionFlushScheduled = false;
  private projectionFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  public constructor(
    private readonly port: WorkerPort,
    private readonly onProjection: (projection: ViewProjectionV3) => void,
    private readonly onTransportError: (message: string) => void,
    private readonly onDiagnostic: (diagnostic: ClientDiagnostic) => void = () => undefined,
    private readonly onProjectionMetrics?: (metrics: ProjectionDeliveryMetrics) => void,
    private readonly onSchedulerMetrics?: (metrics: WorkerSchedulerMetrics) => void,
  ) {
    this.port.addEventListener("message", this.handleMessageBound);
  }

  public initialize(
    seed: number,
    options: {
      cityProfileId?: string;
      initialCash?: number;
      rivalStrategy?: "conservative" | "expansionist";
    } = {},
  ): Promise<WorkerResponse> {
    return this.send(
      initializeGameRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "InitializeGame",
        payload: { seed, ...options },
      }),
    );
  }

  /** Petición técnica: cambia lo que se dibuja, no el mundo (D-089). */
  public setObservedDistrict(districtId: string): Promise<WorkerResponse> {
    return this.send(
      setObservedDistrictRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "SetObservedDistrict",
        payload: { districtId },
      }),
    );
  }

  public setRunState(
    state: "paused" | "running",
    speed: 1 | 2 | 4 | 8 | 16,
  ): Promise<WorkerResponse> {
    return this.send(
      setRunStateRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "SetRunState",
        payload: { state, speed },
      }),
    );
  }

  public placeTestStructure(
    cell: { x: number; y: number },
    districtId: DistrictId,
  ): Promise<WorkerResponse> {
    return this.send(
      submitCommandRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "SubmitCommand",
        payload: {
          command: {
            commandId: this.nextCommandId(),
            issuedByPersonId: parsePersonId("person_00000001"),
            actingAsOrganizationId: parseOrganizationId("org_00000001"),
            type: "PlaceTestStructure",
            payload: { districtId, cell },
          },
        },
      }),
    );
  }

  public buyParcel(parcelId: string): Promise<WorkerResponse> {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "BuyParcel",
      payload: { parcelId: parseParcelId(parcelId) },
    });
  }

  public sellParcel(parcelId: string): Promise<WorkerResponse> {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "SellParcel",
      payload: { parcelId: parseParcelId(parcelId) },
    });
  }

  /**
   * V.d-7 · el comando lleva el conjunto; la UI single-parcel envía `[parcelId]`.
   * V.d-7C · `placementId` sólo se añade cuando el jugador confirmó una colocación en el mapa: sin
   * ella el payload viaja idéntico que antes, así que la omisión no reescribe partidas guardadas.
   */
  public startConstruction(
    parcelIds: readonly string[],
    buildingType: BuildingType,
    placementId?: string,
    headquartersVariantId?: "cupola" | "courtyard",
  ) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "StartConstruction",
      payload: {
        parcelIds: parcelIds.map(parseParcelId),
        buildingType,
        ...(headquartersVariantId ? { headquartersVariantId } : {}),
        ...(placementId === undefined
          ? {}
          : { placementId: parseDevelopmentPlacementId(placementId) }),
      },
    });
  }

  /**
   * V.d-7C · petición técnica de sólo lectura. Pide al motor las colocaciones legales de un proyecto
   * concreto; no avanza ticks, no consume permisos y no sustituye nunca la validación del comando.
   * `null` es «el Worker rechazó o devolvió algo que no es este contrato», y la UI lo trata como
   * error de petición, no como «no hay candidatos».
   */
  public async getDevelopmentPlacementCandidates(input: {
    districtId: string;
    parcelIds: readonly string[];
    buildingType: BuildingType;
  }): Promise<DevelopmentPlacementCandidates | null> {
    const response = await this.send(
      getDevelopmentPlacementCandidatesRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "GetDevelopmentPlacementCandidates",
        payload: {
          districtId: parseDistrictId(input.districtId),
          parcelIds: input.parcelIds.map(parseParcelId),
          buildingType: input.buildingType,
        },
      }) as WorkerRequest,
    );
    if (response.type !== "RequestSucceeded") return null;
    const parsed = developmentPlacementCandidatesSchema.safeParse(response.payload.result);
    return parsed.success ? (parsed.data as DevelopmentPlacementCandidates) : null;
  }

  public async getDevelopmentAvailability(input: {
    districtId: string;
    anchorParcelId: string;
    buildingType: BuildingType;
  }): Promise<DevelopmentAvailability | null> {
    const response = await this.send(
      getDevelopmentAvailabilityRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "GetDevelopmentAvailability",
        payload: {
          districtId: parseDistrictId(input.districtId),
          anchorParcelId: parseParcelId(input.anchorParcelId),
          buildingType: input.buildingType,
        },
      }) as WorkerRequest,
    );
    if (response.type !== "RequestSucceeded") return null;
    const parsed = developmentAvailabilitySchema.safeParse(response.payload.result);
    return parsed.success ? parsed.data : null;
  }

  public assignTenant(buildingId: string, tenantId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "AssignTenant",
      payload: { buildingId: parseBuildingId(buildingId), tenantId: parseTenantId(tenantId) },
    });
  }

  public cancelConstruction(constructionSiteId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "CancelConstruction",
      payload: { constructionSiteId: parseConstructionSiteId(constructionSiteId) },
    });
  }

  public upgradeBuilding(buildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "UpgradeBuilding",
      payload: { buildingId: parseBuildingId(buildingId) },
    });
  }

  public lobbyPolicy(policyId: string, influenceSpend = 1) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "LobbyPolicy",
      payload: { policyId: parsePolicyId(policyId), influenceSpend },
    });
  }

  public proposePolicy(policyId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "ProposePolicy",
      payload: { policyId: parsePolicyId(policyId) },
    });
  }

  public withdrawPolicy(policyId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "WithdrawPolicy",
      payload: { policyId: parsePolicyId(policyId) },
    });
  }

  public commitCrime(targetOrganizationId = "org_00000002") {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "CommitCrime",
      payload: { targetOrganizationId: parseOrganizationId(targetOrganizationId) },
    });
  }

  public buyMaterials(resource: "cement" | "brick" | "steel", amount: number) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "BuyMaterials",
      payload: { resource, amount },
    });
  }

  public investInProduction(resource: "cement" | "brick" | "steel") {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "InvestInProduction",
      payload: { resource },
    });
  }

  public allocateCrew(constructionSiteId: string, crewCapacity: 1 | 2) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "AllocateCrew",
      payload: { constructionSiteId: parseConstructionSiteId(constructionSiteId), crewCapacity },
    });
  }

  public assignCrew(crewId: string, workOrderId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "AssignCrewToWorkOrder",
      payload: { crewId: parseCrewId(crewId), workOrderId: parseConstructionSiteId(workOrderId) },
    });
  }

  public transferCrew(crewId: string, toDistrictId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "TransferCrew",
      payload: { crewId: parseCrewId(crewId), toDistrictId: parseDistrictId(toDistrictId) },
    });
  }

  public releaseCrew(crewId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "ReleaseCrew",
      payload: { crewId: parseCrewId(crewId) },
    });
  }

  public setProductionPaused(buildingId: string, paused: boolean) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "SetProductionPaused",
      payload: { buildingId: parseBuildingId(buildingId), paused },
    });
  }

  public assignMaintenance(buildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "AssignMaintenance",
      payload: { buildingId: parseBuildingId(buildingId) },
    });
  }

  public orderEnforcerSabotage(enforcerAgentId: string, targetBuildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "OrderEnforcerAction",
      payload: {
        enforcerAgentId: parseAgentId(enforcerAgentId),
        action: "sabotage_building",
        targetBuildingId: parseBuildingId(targetBuildingId),
      },
    });
  }

  public clearRuin(buildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "ClearRuin",
      payload: { buildingId: parseBuildingId(buildingId) },
    });
  }

  public repairBuilding(buildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "RepairBuilding",
      payload: { buildingId: parseBuildingId(buildingId) },
    });
  }

  public requestLoan(amount: number, termMonths: number, collateralParcelId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "RequestLoan",
      payload: {
        amount: parseMoney(amount),
        termMonths,
        collateralParcelId: parseParcelId(collateralParcelId),
      },
    });
  }

  public acceptLoanOffer(loanId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "AcceptLoanOffer",
      payload: { loanId: parseLoanId(loanId) },
    });
  }

  public setMaintenancePolicy(policy: "balanced" | "deferred") {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "SetMaintenancePolicy",
      payload: { policy },
    });
  }

  public setAutomationPolicy(payload: {
    property?: "manual" | "fill_vacancies";
    finance?: "manual" | "cover_shortfall";
    maintenanceRepairThreshold?: number | null;
  }) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "SetAutomationPolicy",
      payload,
    });
  }

  public requestPermit(
    parcelIds: readonly string[],
    buildingType: "courtyard_home" | "workshop" | "cement_plant" | "brickworks" | "steelworks",
  ) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "RequestPermit",
      payload: { parcelIds: parcelIds.map(parseParcelId), buildingType },
    });
  }

  public buyInsurance(buildingId: string, coverage: "fire_basic" | "fire_plus") {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "BuyInsurance",
      payload: { buildingId: parseBuildingId(buildingId), coverage },
    });
  }

  public cancelInsurance(buildingId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "CancelInsurance",
      payload: { buildingId: parseBuildingId(buildingId) },
    });
  }

  public requestRefinancing(loanId: string, termMonths: 6 | 12 | 24) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "RequestRefinancing",
      payload: { loanId: parseLoanId(loanId), termMonths },
    });
  }

  public placeAuctionBid(loanId: string, amount: number) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "PlaceAuctionBid",
      payload: { loanId: parseLoanId(loanId), amount: parseMoney(amount) },
    });
  }

  public withdrawAuctionBid(loanId: string) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "WithdrawAuctionBid",
      payload: { loanId: parseLoanId(loanId) },
    });
  }

  public submitPublicBid(contractId: string, amount: number) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "SubmitPublicBid",
      payload: { contractId, amount: parseMoney(amount) },
    });
  }

  public commissionIntelligence(subjectOrganizationId: string, kind: IntelKind) {
    return this.submitProductCommand({
      commandId: this.nextCommandId(),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "CommissionIntelligence",
      payload: { subjectOrganizationId: parseOrganizationId(subjectOrganizationId), kind },
    });
  }

  public saveSnapshot(): Promise<WorkerResponse> {
    return this.send(
      saveSnapshotRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "SaveSnapshot",
        payload: {},
      }),
    );
  }

  public loadSnapshot(snapshot: SnapshotV3): Promise<WorkerResponse> {
    return this.send(
      loadSnapshotRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "LoadSnapshot",
        payload: { snapshot },
      }),
    );
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.port.removeEventListener?.("message", this.handleMessageBound);
    this.port.terminate?.();
    if (this.projectionFlushTimer !== null) clearTimeout(this.projectionFlushTimer);
    this.projectionFlushTimer = null;
    this.projectionFlushScheduled = false;
    this.pendingProjectionPayload = null;
    this.pending.clear();
  }

  private send(request: WorkerRequest): Promise<WorkerResponse> {
    return new Promise((resolve) => {
      this.pending.set(request.requestId, { resolve, label: requestLabel(request) });
      this.port.postMessage(request);
    });
  }

  private submitProductCommand(command: ProductCommand): Promise<WorkerResponse> {
    return this.send(
      submitCommandRequestSchema.parse({
        protocolVersion: 3,
        requestId: this.nextRequestId(),
        type: "SubmitCommand",
        payload: { command },
      }) as WorkerRequest,
    );
  }

  private nextCommandId() {
    return parseCommandId(`command-${this.commandSession}-${this.nextCommandNumber++}`);
  }

  private nextRequestId() {
    return requestIdSchema.parse(`request-${this.nextRequestNumber++}`);
  }

  private scheduleProjectionFlush(): void {
    if (this.disposed || this.projectionFlushScheduled) return;
    this.projectionFlushScheduled = true;
    this.projectionFlushTimer = setTimeout(() => {
      this.projectionFlushTimer = null;
      if (this.disposed) return;
      this.projectionFlushScheduled = false;
      const payload = this.pendingProjectionPayload;
      this.pendingProjectionPayload = null;
      if (payload === null) return;
      const measure = this.onProjectionMetrics !== undefined;
      const validationStartedAt = measure ? performance.now() : 0;
      const projection = viewProjectionV3Schema.safeParse(payload);
      if (!projection.success) {
        this.onTransportError("La proyección del Worker no es válida.");
        return;
      }
      const validationFinishedAt = measure ? performance.now() : 0;
      this.onProjection(projection.data as ViewProjectionV3);
      if (measure) {
        try {
          this.onProjectionMetrics?.({
            validationMs: validationFinishedAt - validationStartedAt,
            deliveryCallbackMs: performance.now() - validationFinishedAt,
          });
        } catch {
          // La instrumentación QA no debe interferir con la entrega de la proyección.
        }
      }
    }, 0);
  }

  private handleMessage(rawResponse: unknown): void {
    if (this.disposed) return;
    const schedulerMetrics = parseWorkerSchedulerMetrics(rawResponse);
    if (schedulerMetrics) {
      try {
        this.onSchedulerMetrics?.(schedulerMetrics);
      } catch {
        // QA telemetry must not affect the gameplay protocol or session state.
      }
      return;
    }
    const parsed = workerResponseSchema.safeParse(rawResponse);
    if (!parsed.success) {
      const message = "El Worker devolvió un mensaje inválido.";
      this.onTransportError(message);
      this.onDiagnostic({ kind: "transportError", message });
      return;
    }
    const response = parsed.data;
    if (response.type === "ProjectionPublished") {
      // Backpressure (playtest 2026-12-11): el worker puede publicar más rápido de lo que el hilo
      // principal consume. Conservamos sólo el payload más reciente y lo validamos una vez por
      // macrotarea; las proyecciones intermedias se descartan sin parsear, que es donde se iba el
      // tiempo y la memoria.
      this.pendingProjectionPayload = response.payload;
      this.scheduleProjectionFlush();
      return;
    }
    if (response.type === "SimulationMetricsPublished") {
      this.onDiagnostic({ kind: "metrics", metrics: response.payload });
      return;
    }
    const pending = this.pending.get(response.requestId);
    if (response.type === "RequestFailed") {
      this.onDiagnostic({
        kind: "commandRejected",
        code: response.payload.code,
        message: response.payload.message,
      });
    } else if (pending?.label.startsWith("SubmitCommand:")) {
      this.onDiagnostic({ kind: "commandAccepted", label: pending.label });
    }
    pending?.resolve(response);
    this.pending.delete(response.requestId);
  }
}

function requestLabel(request: WorkerRequest): string {
  return request.type === "SubmitCommand"
    ? `SubmitCommand:${request.payload.command.type}`
    : request.type;
}
