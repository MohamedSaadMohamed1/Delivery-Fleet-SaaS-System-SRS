import 'dart:convert';
import 'package:equatable/equatable.dart';
import 'package:shared_preferences/shared_preferences.dart';

class InspectionAngleModel extends Equatable {
  final String id;
  final String title;
  final String description;

  const InspectionAngleModel({
    required this.id,
    required this.title,
    required this.description,
  });

  factory InspectionAngleModel.fromJson(Map<String, dynamic> json) {
    return InspectionAngleModel(
      id: json['id']?.toString() ?? 'front',
      title: json['title']?.toString() ?? 'زاوية الفحص',
      description: json['description']?.toString() ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'description': description,
      };

  @override
  List<Object?> get props => [id, title, description];
}

class FleetPolicyModel extends Equatable {
  final String id;
  final String vehicleType;
  final int overspeedLimitKmh;
  final int maintenanceIntervalKm;
  final int warningThresholdKm;
  final double dailyAllowanceSar;
  final List<String> requiredSafetyItems;
  final List<InspectionAngleModel> inspectionSchema;

  const FleetPolicyModel({
    required this.id,
    required this.vehicleType,
    required this.overspeedLimitKmh,
    required this.maintenanceIntervalKm,
    required this.warningThresholdKm,
    required this.dailyAllowanceSar,
    required this.requiredSafetyItems,
    required this.inspectionSchema,
  });

  factory FleetPolicyModel.fromJson(Map<String, dynamic> json) {
    final rawSafety = (json['required_safety_items'] as List?) ?? const [];
    final rawAngles = (json['inspection_schema'] as List?) ?? const [];
    return FleetPolicyModel(
      id: json['id']?.toString() ?? '',
      vehicleType: (json['vehicle_type']?.toString() ?? 'CAR').toUpperCase(),
      overspeedLimitKmh: int.tryParse(json['overspeed_limit_kmh']?.toString() ?? '120') ?? 120,
      maintenanceIntervalKm: int.tryParse(json['maintenance_interval_km']?.toString() ?? '10000') ?? 10000,
      warningThresholdKm: int.tryParse(json['warning_threshold_km']?.toString() ?? '1000') ?? 1000,
      dailyAllowanceSar: double.tryParse(json['daily_allowance_sar']?.toString() ?? '0') ?? 0.0,
      requiredSafetyItems: rawSafety.map((e) => e.toString()).where((s) => s.isNotEmpty).toList(),
      inspectionSchema: rawAngles
          .whereType<Map>()
          .map((e) => InspectionAngleModel.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'vehicle_type': vehicleType,
        'overspeed_limit_kmh': overspeedLimitKmh,
        'maintenance_interval_km': maintenanceIntervalKm,
        'warning_threshold_km': warningThresholdKm,
        'daily_allowance_sar': dailyAllowanceSar,
        'required_safety_items': requiredSafetyItems,
        'inspection_schema': inspectionSchema.map((e) => e.toJson()).toList(),
      };

  static FleetPolicyModel defaultFor(String vehicleType) {
    final vType = vehicleType.toUpperCase();
    if (vType == 'MOTORCYCLE') {
      return const FleetPolicyModel(
        id: 'default-motorcycle',
        vehicleType: 'MOTORCYCLE',
        overspeedLimitKmh: 80,
        maintenanceIntervalKm: 2000,
        warningThresholdKm: 300,
        dailyAllowanceSar: 25.0,
        requiredSafetyItems: [
          'خوذة حماية معتمدة',
          'سترة عاكسة',
          'قفازات مبطنة',
          'صندوق حفظ حراري مطابق للاشتراطات',
        ],
        inspectionSchema: [
          InspectionAngleModel(
            id: 'front',
            title: '1. الواجهة والمقود والعداد',
            description: 'صورة واضحة للمصابيح الأمامية والمرايا والمقود وقراءة العداد',
          ),
          InspectionAngleModel(
            id: 'rear',
            title: '2. الصندوق الحراري ولوحة الأرقام',
            description: 'صورة للصندوق الحراري المثبت وقفل الإغلاق واللوحة الخلفية',
          ),
          InspectionAngleModel(
            id: 'right',
            title: '3. الجانب الأيمن وحالة الإطار',
            description: 'سلامة الهيكل الأيمن والعادم والإطار والفرامل',
          ),
          InspectionAngleModel(
            id: 'left',
            title: '4. الجانب الأيسر والجنزير وتجهيزات السلامة',
            description: 'سلسلة الحركة والإطار الأمامي مع الخوذة والسترة العاكسة',
          ),
        ],
      );
    }

    return const FleetPolicyModel(
      id: 'default-car',
      vehicleType: 'CAR',
      overspeedLimitKmh: 120,
      maintenanceIntervalKm: 10000,
      warningThresholdKm: 1000,
      dailyAllowanceSar: 60.0,
      requiredSafetyItems: [
        'حقيبة إسعافات أولية',
        'طفاية حريق سارية',
        'مثلث تحذير عاكس',
      ],
      inspectionSchema: [
        InspectionAngleModel(
          id: 'front',
          title: '1. الواجهة واللوحة',
          description: 'صورة حية مباشرة للصدام الأمامي واللوحة',
        ),
        InspectionAngleModel(
          id: 'rear',
          title: '2. الجهة الخلفية',
          description: 'صورة واضحة للحقيبة الخلفية والمصابيح',
        ),
        InspectionAngleModel(
          id: 'right',
          title: '3. الجانب الأيمن',
          description: 'سلامة الأبواب وهيكل الجانب الأيمن',
        ),
        InspectionAngleModel(
          id: 'left',
          title: '4. الجانب الأيسر',
          description: 'سلامة الإطارات ومقابض الجانب الأيسر',
        ),
      ],
    );
  }

  static const _cacheKey = 'asateel_cached_fleet_policies_v2';

  static Future<void> savePoliciesToCache(List<FleetPolicyModel> policies) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(
        _cacheKey,
        jsonEncode(policies.map((p) => p.toJson()).toList()),
      );
    } catch (_) {}
  }

  static Future<Map<String, FleetPolicyModel>> loadPoliciesFromCache() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_cacheKey);
      if (raw != null && raw.isNotEmpty) {
        final decoded = jsonDecode(raw) as List<dynamic>;
        final map = <String, FleetPolicyModel>{};
        for (final item in decoded) {
          if (item is Map) {
            final pol = FleetPolicyModel.fromJson(Map<String, dynamic>.from(item));
            map[pol.vehicleType] = pol;
          }
        }
        if (map.isNotEmpty) return map;
      }
    } catch (_) {}
    return {
      'CAR': defaultFor('CAR'),
      'MOTORCYCLE': defaultFor('MOTORCYCLE'),
    };
  }

  @override
  List<Object?> get props => [
        id,
        vehicleType,
        overspeedLimitKmh,
        maintenanceIntervalKm,
        warningThresholdKm,
        dailyAllowanceSar,
        requiredSafetyItems,
        inspectionSchema,
      ];
}
