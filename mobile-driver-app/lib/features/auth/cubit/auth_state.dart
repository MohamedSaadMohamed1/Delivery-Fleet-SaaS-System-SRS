import 'package:equatable/equatable.dart';
import '../models/auth_driver_model.dart';

abstract class AuthState extends Equatable {
  const AuthState();

  @override
  List<Object?> get props => [];
}

class AuthInitial extends AuthState {
  const AuthInitial();
}

class AuthLoading extends AuthState {
  final String? message;
  const AuthLoading({this.message});

  @override
  List<Object?> get props => [message];
}

class Authenticated extends AuthState {
  final AuthDriverModel driver;
  final String token;

  const Authenticated({
    required this.driver,
    required this.token,
  });

  @override
  List<Object?> get props => [driver, token];
}

class Unauthenticated extends AuthState {
  final String? message;
  final bool sessionExpired;

  const Unauthenticated({this.message, this.sessionExpired = false});

  @override
  List<Object?> get props => [message, sessionExpired];
}

class AuthOtpSentState extends AuthState {
  final String phone;
  final String demoOtp;
  final String? purpose; // 'login' or 'forgot_password'

  const AuthOtpSentState({
    required this.phone,
    required this.demoOtp,
    this.purpose = 'login',
  });

  @override
  List<Object?> get props => [phone, demoOtp, purpose];
}

class AuthErrorState extends AuthState {
  final String error;

  const AuthErrorState(this.error);

  @override
  List<Object?> get props => [error];
}
