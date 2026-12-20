import 'package:equatable/equatable.dart';

class TargetTierModel extends Equatable {
  final String title;
  final int requiredOrders;
  final double bonusSar;
  final bool isCompleted;

  const TargetTierModel({
    required this.title,
    required this.requiredOrders,
    required this.bonusSar,
    required this.isCompleted,
  });

  @override
  List<Object?> get props => [title, requiredOrders, bonusSar, isCompleted];
}

class TargetProgressModel extends Equatable {
  final String partnerName;
  final int todayCompletedOrders;
  final int todayTargetOrders;
  final double peakHourBonusSar;
  final int monthCompletedOrders;
  final int monthTargetOrders;
  final List<TargetTierModel> tiers;

  const TargetProgressModel({
    this.partnerName = 'أسطول خاص مباشر',
    required this.todayCompletedOrders,
    required this.todayTargetOrders,
    required this.peakHourBonusSar,
    required this.monthCompletedOrders,
    required this.monthTargetOrders,
    required this.tiers,
  });

  double get todayProgressRatio =>
      todayTargetOrders > 0 ? (todayCompletedOrders / todayTargetOrders).clamp(0.0, 1.0) : 0.0;

  double get monthProgressRatio =>
      monthTargetOrders > 0 ? (monthCompletedOrders / monthTargetOrders).clamp(0.0, 1.0) : 0.0;

  int get remainingForToday =>
      (todayTargetOrders - todayCompletedOrders).clamp(0, todayTargetOrders);

  TargetProgressModel copyWith({
    String? partnerName,
    int? todayCompletedOrders,
    int? todayTargetOrders,
    double? peakHourBonusSar,
    int? monthCompletedOrders,
    int? monthTargetOrders,
    List<TargetTierModel>? tiers,
  }) {
    return TargetProgressModel(
      partnerName: partnerName ?? this.partnerName,
      todayCompletedOrders: todayCompletedOrders ?? this.todayCompletedOrders,
      todayTargetOrders: todayTargetOrders ?? this.todayTargetOrders,
      peakHourBonusSar: peakHourBonusSar ?? this.peakHourBonusSar,
      monthCompletedOrders: monthCompletedOrders ?? this.monthCompletedOrders,
      monthTargetOrders: monthTargetOrders ?? this.monthTargetOrders,
      tiers: tiers ?? this.tiers,
    );
  }

  factory TargetProgressModel.fromJson(Map<String, dynamic> json) {
    List<TargetTierModel> tiersList = [];
    if (json['tiers'] is List) {
      tiersList = (json['tiers'] as List).map((t) {
        return TargetTierModel(
          title: t['title']?.toString() ?? '',
          requiredOrders: int.tryParse(t['required_orders']?.toString() ?? '0') ?? 0,
          bonusSar: double.tryParse(t['bonus_sar']?.toString() ?? '0') ?? 0.0,
          isCompleted: t['is_completed'] == true,
        );
      }).toList();
    }

    return TargetProgressModel(
      partnerName: json['partner_name']?.toString() ?? 'أسطول خاص مباشر',
      todayCompletedOrders: int.tryParse(json['today_completed_orders']?.toString() ?? '0') ?? 0,
      todayTargetOrders: int.tryParse(json['today_target_orders']?.toString() ?? '15') ?? 15,
      peakHourBonusSar: double.tryParse(json['peak_hour_bonus_sar']?.toString() ?? '0') ?? 0.0,
      monthCompletedOrders: int.tryParse(json['month_completed_orders']?.toString() ?? '0') ?? 0,
      monthTargetOrders: int.tryParse(json['month_target_orders']?.toString() ?? '350') ?? 350,
      tiers: tiersList,
    );
  }

  static TargetProgressModel empty() {
    return const TargetProgressModel(
      partnerName: 'أسطول خاص مباشر',
      todayCompletedOrders: 0,
      todayTargetOrders: 15,
      peakHourBonusSar: 0.0,
      monthCompletedOrders: 0,
      monthTargetOrders: 350,
      tiers: [],
    );
  }

  @override
  List<Object?> get props => [
        partnerName,
        todayCompletedOrders,
        todayTargetOrders,
        peakHourBonusSar,
        monthCompletedOrders,
        monthTargetOrders,
        tiers,
      ];
}
