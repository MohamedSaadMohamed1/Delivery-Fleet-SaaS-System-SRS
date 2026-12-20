import 'package:equatable/equatable.dart';

class DriverModel extends Equatable {
  final String id;
  final String tenantId;
  final String companyName;
  final String name;
  final String nationalId;
  final String phone;
  final String partnerName;
  final String? vehicleId;
  final String? vehicleModel;
  final String? vehiclePlate;
  final bool hasActiveCustody;
  final String tgaStatus;
  final String tgaCardNumber;
  final String? iqamaExpiryDate;
  final String? licenseExpiryDate;
  final String docStatus;
  final double slaRate;
  final double rating;
  final double baseSalary;
  final int todayOrders;
  final int currentMonthOrders;
  final int monthlyTargetOrders;
  final String bankName;
  final String ibanMasked;
  final bool isOnline;

  const DriverModel({
    required this.id,
    this.tenantId = '',
    this.companyName = '',
    required this.name,
    required this.nationalId,
    required this.phone,
    required this.partnerName,
    this.vehicleId,
    this.vehicleModel,
    this.vehiclePlate,
    this.hasActiveCustody = false,
    required this.tgaStatus,
    this.tgaCardNumber = '',
    this.iqamaExpiryDate,
    this.licenseExpiryDate,
    this.docStatus = 'COMPLIANT',
    this.slaRate = 100.0,
    this.rating = 5.0,
    this.baseSalary = 0.0,
    this.todayOrders = 0,
    this.currentMonthOrders = 0,
    this.monthlyTargetOrders = 350,
    required this.bankName,
    required this.ibanMasked,
    this.isOnline = false,
  });

  String get initials {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'س';
    if (parts.length == 1) return parts.first.substring(0, 1);
    return '${parts.first.substring(0, 1)}.${parts.last.substring(0, 1)}';
  }

  DriverModel copyWith({
    String? id,
    String? tenantId,
    String? companyName,
    String? name,
    String? nationalId,
    String? phone,
    String? partnerName,
    String? vehicleId,
    String? vehicleModel,
    String? vehiclePlate,
    bool? hasActiveCustody,
    String? tgaStatus,
    String? tgaCardNumber,
    String? iqamaExpiryDate,
    String? licenseExpiryDate,
    String? docStatus,
    double? slaRate,
    double? rating,
    double? baseSalary,
    int? todayOrders,
    int? currentMonthOrders,
    int? monthlyTargetOrders,
    String? bankName,
    String? ibanMasked,
    bool? isOnline,
    bool clearVehicle = false,
  }) {
    return DriverModel(
      id: id ?? this.id,
      tenantId: tenantId ?? this.tenantId,
      companyName: companyName ?? this.companyName,
      name: name ?? this.name,
      nationalId: nationalId ?? this.nationalId,
      phone: phone ?? this.phone,
      partnerName: partnerName ?? this.partnerName,
      vehicleId: clearVehicle ? null : (vehicleId ?? this.vehicleId),
      vehicleModel: clearVehicle ? null : (vehicleModel ?? this.vehicleModel),
      vehiclePlate: clearVehicle ? null : (vehiclePlate ?? this.vehiclePlate),
      hasActiveCustody: hasActiveCustody ?? this.hasActiveCustody,
      tgaStatus: tgaStatus ?? this.tgaStatus,
      tgaCardNumber: tgaCardNumber ?? this.tgaCardNumber,
      iqamaExpiryDate: iqamaExpiryDate ?? this.iqamaExpiryDate,
      licenseExpiryDate: licenseExpiryDate ?? this.licenseExpiryDate,
      docStatus: docStatus ?? this.docStatus,
      slaRate: slaRate ?? this.slaRate,
      rating: rating ?? this.rating,
      baseSalary: baseSalary ?? this.baseSalary,
      todayOrders: todayOrders ?? this.todayOrders,
      currentMonthOrders: currentMonthOrders ?? this.currentMonthOrders,
      monthlyTargetOrders: monthlyTargetOrders ?? this.monthlyTargetOrders,
      bankName: bankName ?? this.bankName,
      ibanMasked: ibanMasked ?? this.ibanMasked,
      isOnline: isOnline ?? this.isOnline,
    );
  }

  static String _maskIban(dynamic rawIban) {
    final s = rawIban?.toString().trim() ?? '';
    if (s.isEmpty) return 'غير مسجل بعد';
    if (s.length <= 6) return s;
    return '${s.substring(0, 4)}••••••••${s.substring(s.length - 4)}';
  }

  factory DriverModel.fromJson(Map<String, dynamic> json) {
    final rawPlate = json['assigned_vehicle_plate']?.toString().trim() ?? '';
    final plate = (rawPlate.isNotEmpty && rawPlate != 'غير معينة') ? rawPlate : null;
    final model = json['assigned_vehicle_model']?.toString().trim();
    final isActive = json['active_custody'] == true && plate != null;

    return DriverModel(
      id: json['id']?.toString() ?? '',
      tenantId: json['tenant_id']?.toString() ?? '',
      companyName: json['company_name']?.toString() ?? '',
      name: json['full_name']?.toString() ?? json['name']?.toString() ?? '',
      nationalId: json['national_id_iqama']?.toString() ?? json['iqama_or_national_id']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      partnerName: json['assigned_partner_name']?.toString() ?? json['partner_name']?.toString() ?? 'أسطول خاص مباشر',
      vehicleId: isActive ? json['assigned_vehicle_id']?.toString() : null,
      vehicleModel: isActive ? (model?.isNotEmpty == true ? model : null) : null,
      vehiclePlate: isActive ? plate : null,
      hasActiveCustody: isActive,
      tgaStatus: json['compliance_status']?.toString() ?? json['tga_status']?.toString() ?? 'COMPLIANT',
      tgaCardNumber: json['tga_card_number']?.toString() ?? '',
      iqamaExpiryDate: json['iqama_expiry_date']?.toString(),
      licenseExpiryDate: json['license_expiry_date']?.toString(),
      docStatus: json['doc_status']?.toString() ?? 'COMPLIANT',
      slaRate: double.tryParse(json['sla_rate']?.toString() ?? '100') ?? 100.0,
      rating: double.tryParse(json['rating']?.toString() ?? '5.0') ?? 5.0,
      baseSalary: double.tryParse(json['base_salary']?.toString() ?? '0') ?? 0.0,
      todayOrders: int.tryParse(json['today_orders']?.toString() ?? '0') ?? 0,
      currentMonthOrders: int.tryParse(json['current_month_orders']?.toString() ?? '0') ?? 0,
      monthlyTargetOrders: int.tryParse(json['monthly_target_orders']?.toString() ?? '350') ?? 350,
      bankName: (json['bank_name']?.toString().trim().isNotEmpty == true)
          ? json['bank_name'].toString()
          : 'حساب التحويل البنكي (WPS)',
      ibanMasked: _maskIban(json['iban']),
      isOnline: json['is_online'] == true,
    );
  }

  @override
  List<Object?> get props => [
        id,
        tenantId,
        companyName,
        name,
        nationalId,
        phone,
        partnerName,
        vehicleId,
        vehicleModel,
        vehiclePlate,
        hasActiveCustody,
        tgaStatus,
        tgaCardNumber,
        iqamaExpiryDate,
        licenseExpiryDate,
        docStatus,
        slaRate,
        rating,
        baseSalary,
        todayOrders,
        currentMonthOrders,
        monthlyTargetOrders,
        bankName,
        ibanMasked,
        isOnline,
      ];
}
