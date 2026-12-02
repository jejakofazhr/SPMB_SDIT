import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter.')
});

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(3, 'Nama lengkap minimal 3 karakter.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    phone: z
      .string()
      .trim()
      .regex(/^(08|628|\+628)[0-9]{7,13}$/, 'Gunakan nomor WhatsApp aktif (diawali 08 atau 628).'),
    email: z.string().trim().email('Masukkan alamat email yang valid.'),
    password: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter.')
      .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf.')
      .regex(/[0-9]/, 'Kata sandi harus mengandung angka.'),
    confirm_password: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.')
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Konfirmasi kata sandi tidak sama.',
    path: ['confirm_password']
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email terdaftar yang valid.')
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
