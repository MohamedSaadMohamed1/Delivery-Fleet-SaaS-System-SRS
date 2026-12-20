import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../core/theme/app_theme.dart';
import '../cubit/auth_cubit.dart';
import '../cubit/auth_state.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({super.key});

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _formKey = GlobalKey<FormState>();

  final _companyCodeController = TextEditingController();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _nationalIdController = TextEditingController();
  final _passwordController = TextEditingController();

  String _selectedCity = 'الرياض';
  bool _agreedToTga = true;
  bool _obscurePassword = true;

  final List<String> _cities = [
    'الرياض',
    'جدة',
    'الدمام',
    'مكة المكرمة',
    'المدينة المنورة',
    'الخبر',
    'القصيم',
    'أبها',
  ];

  @override
  void dispose() {
    _companyCodeController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _nationalIdController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    if (!_agreedToTga) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('يرجى الموافقة على شروط ولوائح الهيئة العامة للنقل TGA'),
          backgroundColor: AppColors.accentRed,
        ),
      );
      return;
    }

    context.read<AuthCubit>().register(
          companyCode: _companyCodeController.text.trim(),
          fullName: _nameController.text.trim(),
          phone: _phoneController.text.trim(),
          nationalId: _nationalIdController.text.trim(),
          city: _selectedCity,
          password: _passwordController.text.trim(),
        );
  }

  @override
  Widget build(BuildContext context) {
    return BlocListener<AuthCubit, AuthState>(
      listener: (context, state) {
        if (state is Authenticated) {
          Navigator.of(context).popUntil((route) => route.isFirst);
        } else if (state is AuthErrorState) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(state.error),
              backgroundColor: AppColors.accentRed,
            ),
          );
        }
      },
      child: Scaffold(
        backgroundColor: AppColors.background,
        appBar: AppBar(
          title: const Text('تسجيل كابتن جديد'),
          backgroundColor: Colors.white,
          foregroundColor: AppColors.textPrimary,
          elevation: 0,
        ),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Banner Header
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
                        begin: Alignment.topRight,
                        end: Alignment.bottomLeft,
                      ),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.badge_rounded, color: Colors.white, size: 28),
                        ),
                        const SizedBox(width: 14),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'انضم لأسطول النقل اللوجستي',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 15,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              SizedBox(height: 3),
                              Text(
                                'ربط فوري ومعتمد مع الهيئة العامة للنقل ووصول',
                                style: TextStyle(
                                  color: Color(0xFF94A3B8),
                                  fontSize: 11.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 24),

                  // Full Name
                  _buildLabel('الاسم الرباعي الكامل (كما في الهوية/الإقامة)'),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _nameController,
                    validator: (v) => (v == null || v.trim().length < 5) ? 'يرجى إدخال الاسم الكامل' : null,
                    decoration: _inputDecoration(
                      hint: 'مثال: عبد الله بن محمد العتيبي',
                      icon: Icons.person_outline_rounded,
                    ),
                  ),

                  const SizedBox(height: 18),

                  // National ID
                  _buildLabel('رقم الهوية الوطنية أو رقم الإقامة'),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _nationalIdController,
                    keyboardType: TextInputType.number,
                    validator: (v) {
                      if (v == null || v.trim().length != 10) {
                        return 'رقم الهوية/الإقامة يجب أن يكون مكوناً من 10 أرقام';
                      }
                      return null;
                    },
                    decoration: _inputDecoration(
                      hint: '10xxxxxxxx أو 2xxxxxxxx',
                      icon: Icons.credit_card_rounded,
                    ),
                  ),

                  const SizedBox(height: 18),

                  // Phone
                  _buildLabel('رقم الجوال النشط'),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    textDirection: TextDirection.ltr,
                    textAlign: TextAlign.right,
                    validator: (v) {
                      if (v == null || v.trim().length < 10) {
                        return 'يرجى إدخال رقم جوال صحيح (05xxxxxxxx)';
                      }
                      return null;
                    },
                    decoration: _inputDecoration(
                      hint: '05xxxxxxxx',
                      icon: Icons.phone_iphone_rounded,
                    ),
                  ),

                  const SizedBox(height: 18),

                  // City Dropdown
                  _buildLabel('مدينة العمل الرئيسية'),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: _selectedCity,
                    decoration: _inputDecoration(
                      hint: 'اختر المدينة',
                      icon: Icons.location_on_outlined,
                    ),
                    items: _cities.map((city) {
                      return DropdownMenuItem(value: city, child: Text(city));
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedCity = val);
                    },
                  ),

                  const SizedBox(height: 18),

                  // Company Code (Real Multi-Tenant RLS Link)
                  _buildLabel('كود الشركة المعتمد من مدير التشغيل (Company Code)'),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _companyCodeController,
                    textDirection: TextDirection.ltr,
                    textAlign: TextAlign.right,
                    validator: (v) => (v == null || v.trim().length < 4)
                        ? 'يرجى إدخال كود الشركة الصحيح (مثل TENANT-COMP-...)'
                        : null,
                    decoration: _inputDecoration(
                      hint: 'مثال: TENANT-COMP-793',
                      icon: Icons.business_rounded,
                    ),
                  ),

                  const SizedBox(height: 18),

                  // Password
                  _buildLabel('كلمة المرور للحساب'),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _passwordController,
                    obscureText: _obscurePassword,
                    validator: (v) => (v == null || v.trim().length < 4) ? 'كلمة المرور يجب ألا تقل عن 4 خانات' : null,
                    decoration: InputDecoration(
                      hintText: '••••••••',
                      prefixIcon: const Icon(Icons.lock_outline_rounded, color: AppColors.textMuted),
                      suffixIcon: IconButton(
                        icon: Icon(
                          _obscurePassword ? Icons.visibility_off_rounded : Icons.visibility_rounded,
                          color: AppColors.textMuted,
                        ),
                        onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                      ),
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: AppColors.border),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: AppColors.border),
                      ),
                    ),
                  ),

                  const SizedBox(height: 20),

                  // TGA compliance checkbox
                  InkWell(
                    onTap: () => setState(() => _agreedToTga = !_agreedToTga),
                    borderRadius: BorderRadius.circular(8),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Checkbox(
                          value: _agreedToTga,
                          onChanged: (val) => setState(() => _agreedToTga = val ?? false),
                          activeColor: AppColors.primaryBlue,
                        ),
                        const Expanded(
                          child: Padding(
                            padding: EdgeInsets.only(top: 8),
                            child: Text(
                              'أقر وأتعهد بالالتزام بأنظمة الهيئة العامة للنقل (TGA) واشتراطات وثيقة العمل الحر ورخصة القيادة السارية.',
                              style: TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                                height: 1.4,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 28),

                  // Submit button
                  BlocBuilder<AuthCubit, AuthState>(
                    builder: (context, state) {
                      final isLoading = state is AuthLoading;
                      return SizedBox(
                        height: 52,
                        child: ElevatedButton(
                          onPressed: isLoading ? null : _submit,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.accentEmerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                            elevation: 2,
                          ),
                          child: isLoading
                              ? const SizedBox(
                                  width: 24,
                                  height: 24,
                                  child: CircularProgressIndicator(
                                    color: Colors.white,
                                    strokeWidth: 2.5,
                                  ),
                                )
                              : const Text(
                                  'إنشاء الحساب وبدء التشغيل',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                        ),
                      );
                    },
                  ),

                  const SizedBox(height: 20),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLabel(String text) {
    return Text(
      text,
      style: const TextStyle(
        fontWeight: FontWeight.bold,
        fontSize: 12.5,
        color: AppColors.textPrimary,
      ),
    );
  }

  InputDecoration _inputDecoration({required String hint, required IconData icon}) {
    return InputDecoration(
      hintText: hint,
      prefixIcon: Icon(icon, color: AppColors.textMuted, size: 20),
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: AppColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: AppColors.primaryBlue, width: 1.8),
      ),
    );
  }
}
