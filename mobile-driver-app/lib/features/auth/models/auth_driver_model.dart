import 'dart:convert';
import 'package:equatable/equatable.dart';

class AuthDriverModel extends Equatable {
  final String id;
  final String tenantId;
  final String companyName;
  final String fullName;
  final String phone;
  final String nationalId;
  final String? avatarUrl;
  final String? nationality;
  final String? tgaCardNumber;
  final String? schemeLabel;
  final double rating;

  const AuthDriverModel({
    required this.id,
    this.tenantId = '',
    this.companyName = '',
    required this.fullName,
    required this.phone,
    required this.nationalId,
    this.avatarUrl,
    this.nationality,
    this.tgaCardNumber,
    this.schemeLabel,
    this.rating = 5.0,
  });

  factory AuthDriverModel.fromJson(Map<String, dynamic> json) {
    return AuthDriverModel(
      id: json['id']?.toString() ?? '',
      tenantId: json['tenant_id']?.toString() ?? '',
      companyName: json['company_name']?.toString() ?? '',
      fullName: json['full_name']?.toString() ?? json['name']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      nationalId: json['national_id_iqama']?.toString() ?? json['national_id']?.toString() ?? '',
      avatarUrl: json['avatar_url']?.toString(),
      nationality: json['nationality']?.toString(),
      tgaCardNumber: json['tga_card_number']?.toString(),
      schemeLabel: json['scheme_label']?.toString(),
      rating: (json['rating'] is num) ? (json['rating'] as num).toDouble() : 5.0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'tenant_id': tenantId,
      'company_name': companyName,
      'full_name': fullName,
      'phone': phone,
      'national_id_iqama': nationalId,
      'avatar_url': avatarUrl,
      'nationality': nationality,
      'tga_card_number': tgaCardNumber,
      'scheme_label': schemeLabel,
      'rating': rating,
    };
  }

  String toJsonString() => jsonEncode(toJson());

  factory AuthDriverModel.fromJsonString(String source) =>
      AuthDriverModel.fromJson(jsonDecode(source) as Map<String, dynamic>);

  @override
  List<Object?> get props => [
        id,
        tenantId,
        companyName,
        fullName,
        phone,
        nationalId,
        avatarUrl,
        nationality,
        tgaCardNumber,
        schemeLabel,
        rating,
      ];
}
