import 'package:equatable/equatable.dart';
import 'fleet_policy_model.dart';

enum CustodySessionType {
  checkoutShiftStart, // استلام بداية الوردية
  checkinShiftEnd,    // تسليم نهاية الوردية
}

class CustodyInspectionSide extends Equatable {
  final String id;
  final String title;
  final String description;
  final bool isCaptured;
  final bool isUploading;
  final String? imagePath;
  final String? uploadedUrl;
  final DateTime? capturedAt;

  const CustodyInspectionSide({
    required this.id,
    required this.title,
    required this.description,
    this.isCaptured = false,
    this.isUploading = false,
    this.imagePath,
    this.uploadedUrl,
    this.capturedAt,
  });

  CustodyInspectionSide copyWith({
    String? id,
    String? title,
    String? description,
    bool? isCaptured,
    bool? isUploading,
    String? imagePath,
    String? uploadedUrl,
    DateTime? capturedAt,
  }) {
    return CustodyInspectionSide(
      id: id ?? this.id,
      title: title ?? this.title,
      description: description ?? this.description,
      isCaptured: isCaptured ?? this.isCaptured,
      isUploading: isUploading ?? this.isUploading,
      imagePath: imagePath ?? this.imagePath,
      uploadedUrl: uploadedUrl ?? this.uploadedUrl,
      capturedAt: capturedAt ?? this.capturedAt,
    );
  }

  @override
  List<Object?> get props => [
        id,
        title,
        description,
        isCaptured,
        isUploading,
        imagePath,
        uploadedUrl,
        capturedAt,
      ];
}

class CustodySessionModel extends Equatable {
  final String? vehicleId;
  final String vehiclePlate;
  final String vehicleModel;
  final String vehicleType; // CAR | MOTORCYCLE | VAN
  final String powerSource; // PETROL | ELECTRIC | HYBRID
  final Map<String, dynamic> vehicleSpecs;
  final String? equipmentId;
  final String? equipmentSerial;
  final FleetPolicyModel? activePolicy;
  final Map<String, bool> safetyChecklist;
  final CustodySessionType sessionType;
  final int odometerKm;
  final double fuelPercentage;
  final int initialOdometerKm;
  final double initialFuelPercentage;
  final List<CustodyInspectionSide> inspectionSides;
  final bool hasSignature;
  final bool isSubmitted;
  final String? submissionId;
  final bool hasActiveCustody;
  final String? activeVehicleId;
  final String? activeVehiclePlate;
  final String? activeVehicleModel;
  final String activeVehicleType;
  final String activePowerSource;
  final Map<String, dynamic>? handoverSummary;

  const CustodySessionModel({
    this.vehicleId,
    required this.vehiclePlate,
    required this.vehicleModel,
    this.vehicleType = 'CAR',
    this.powerSource = 'PETROL',
    this.vehicleSpecs = const {},
    this.equipmentId,
    this.equipmentSerial,
    this.activePolicy,
    this.safetyChecklist = const {},
    this.sessionType = CustodySessionType.checkoutShiftStart,
    this.odometerKm = 0,
    this.fuelPercentage = 0.0,
    this.initialOdometerKm = 0,
    this.initialFuelPercentage = 0.0,
    required this.inspectionSides,
    this.hasSignature = false,
    this.isSubmitted = false,
    this.submissionId,
    this.hasActiveCustody = false,
    this.activeVehicleId,
    this.activeVehiclePlate,
    this.activeVehicleModel,
    this.activeVehicleType = 'CAR',
    this.activePowerSource = 'PETROL',
    this.handoverSummary,
  });

  String get effectiveVehicleType =>
      (hasActiveCustody ? activeVehicleType : vehicleType).toUpperCase();

  String get effectivePowerSource =>
      (hasActiveCustody ? activePowerSource : powerSource).toUpperCase();

  bool get isMotorcycle => effectiveVehicleType == 'MOTORCYCLE';
  bool get isElectric => effectivePowerSource == 'ELECTRIC';
  bool get isLowBatteryElectric => isElectric && (fuelPercentage * 100) < 15.0;

  int get overspeedLimitKmh =>
      activePolicy?.overspeedLimitKmh ?? (isMotorcycle ? 80 : 120);

  List<String> get requiredSafetyItems =>
      activePolicy?.requiredSafetyItems ?? const [];

  bool get areSafetyItemsComplete {
    if (sessionType == CustodySessionType.checkinShiftEnd) return true;
    final requiredItems = requiredSafetyItems;
    if (requiredItems.isEmpty) return true;
    return requiredItems.every((item) => safetyChecklist[item] == true);
  }

  bool get isInspectionComplete =>
      inspectionSides.every((s) => s.isCaptured) &&
      hasSignature &&
      areSafetyItemsComplete;

  int get completedPhotosCount =>
      inspectionSides.where((s) => s.isCaptured).length;

  int get distanceTraveledKm =>
      initialOdometerKm > 0 && odometerKm >= initialOdometerKm
          ? odometerKm - initialOdometerKm
          : 0;

  double get fuelConsumedPercentage =>
      initialFuelPercentage > 0 && initialFuelPercentage >= fuelPercentage
          ? initialFuelPercentage - fuelPercentage
          : 0.0;

  CustodySessionModel copyWith({
    String? vehicleId,
    String? vehiclePlate,
    String? vehicleModel,
    String? vehicleType,
    String? powerSource,
    Map<String, dynamic>? vehicleSpecs,
    String? equipmentId,
    String? equipmentSerial,
    FleetPolicyModel? activePolicy,
    Map<String, bool>? safetyChecklist,
    CustodySessionType? sessionType,
    int? odometerKm,
    double? fuelPercentage,
    int? initialOdometerKm,
    double? initialFuelPercentage,
    List<CustodyInspectionSide>? inspectionSides,
    bool? hasSignature,
    bool? isSubmitted,
    String? submissionId,
    bool? hasActiveCustody,
    String? activeVehicleId,
    String? activeVehiclePlate,
    String? activeVehicleModel,
    String? activeVehicleType,
    String? activePowerSource,
    Map<String, dynamic>? handoverSummary,
    bool clearActiveVehicle = false,
    bool clearEquipment = false,
  }) {
    return CustodySessionModel(
      vehicleId: clearActiveVehicle ? null : (vehicleId ?? this.vehicleId),
      vehiclePlate: vehiclePlate ?? this.vehiclePlate,
      vehicleModel: vehicleModel ?? this.vehicleModel,
      vehicleType: clearActiveVehicle ? 'CAR' : (vehicleType ?? this.vehicleType),
      powerSource: clearActiveVehicle ? 'PETROL' : (powerSource ?? this.powerSource),
      vehicleSpecs: clearActiveVehicle ? const {} : (vehicleSpecs ?? this.vehicleSpecs),
      equipmentId: clearEquipment || clearActiveVehicle ? null : (equipmentId ?? this.equipmentId),
      equipmentSerial: clearEquipment || clearActiveVehicle ? null : (equipmentSerial ?? this.equipmentSerial),
      activePolicy: activePolicy ?? this.activePolicy,
      safetyChecklist: safetyChecklist ?? this.safetyChecklist,
      sessionType: sessionType ?? this.sessionType,
      odometerKm: odometerKm ?? this.odometerKm,
      fuelPercentage: fuelPercentage ?? this.fuelPercentage,
      initialOdometerKm: initialOdometerKm ?? this.initialOdometerKm,
      initialFuelPercentage: initialFuelPercentage ?? this.initialFuelPercentage,
      inspectionSides: inspectionSides ?? this.inspectionSides,
      hasSignature: hasSignature ?? this.hasSignature,
      isSubmitted: isSubmitted ?? this.isSubmitted,
      submissionId: submissionId ?? this.submissionId,
      hasActiveCustody: hasActiveCustody ?? this.hasActiveCustody,
      activeVehicleId: clearActiveVehicle ? null : (activeVehicleId ?? this.activeVehicleId),
      activeVehiclePlate: clearActiveVehicle ? null : (activeVehiclePlate ?? this.activeVehiclePlate),
      activeVehicleModel: clearActiveVehicle ? null : (activeVehicleModel ?? this.activeVehicleModel),
      activeVehicleType: clearActiveVehicle ? 'CAR' : (activeVehicleType ?? this.activeVehicleType),
      activePowerSource: clearActiveVehicle ? 'PETROL' : (activePowerSource ?? this.activePowerSource),
      handoverSummary: handoverSummary ?? this.handoverSummary,
    );
  }

  static List<CustodyInspectionSide> sidesFromPolicy(
    FleetPolicyModel? policy, {
    String vehicleType = 'CAR',
  }) {
    final resolved = policy ?? FleetPolicyModel.defaultFor(vehicleType);
    if (resolved.inspectionSchema.isNotEmpty) {
      return resolved.inspectionSchema
          .map((a) => CustodyInspectionSide(
                id: a.id,
                title: a.title,
                description: a.description,
              ))
          .toList();
    }
    return freshSides();
  }

  static List<CustodyInspectionSide> freshSides({String vehicleType = 'CAR'}) {
    return sidesFromPolicy(FleetPolicyModel.defaultFor(vehicleType), vehicleType: vehicleType);
  }

  static CustodySessionModel initial() {
    return CustodySessionModel(
      vehicleId: null,
      vehiclePlate: '',
      vehicleModel: '',
      vehicleType: 'CAR',
      powerSource: 'PETROL',
      activePolicy: FleetPolicyModel.defaultFor('CAR'),
      safetyChecklist: const {},
      sessionType: CustodySessionType.checkoutShiftStart,
      odometerKm: 0,
      fuelPercentage: 0.0,
      initialOdometerKm: 0,
      initialFuelPercentage: 0.0,
      hasSignature: false,
      hasActiveCustody: false,
      inspectionSides: freshSides(),
    );
  }

  @override
  List<Object?> get props => [
        vehicleId,
        vehiclePlate,
        vehicleModel,
        vehicleType,
        powerSource,
        vehicleSpecs,
        equipmentId,
        equipmentSerial,
        activePolicy,
        safetyChecklist,
        sessionType,
        odometerKm,
        fuelPercentage,
        initialOdometerKm,
        initialFuelPercentage,
        inspectionSides,
        hasSignature,
        isSubmitted,
        submissionId,
        hasActiveCustody,
        activeVehicleId,
        activeVehiclePlate,
        activeVehicleModel,
        activeVehicleType,
        activePowerSource,
        handoverSummary,
      ];
}
