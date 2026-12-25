import { z } from 'zod';

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
export const PASSWORD_MESSAGE =
  'Password must be 8–64 characters and include an uppercase letter, a lowercase letter, a digit and a special character';
export const PHONE_REGEX = /^[6-9]\d{9}$/;
export const PHONE_MESSAGE = 'Enter a valid 10-digit Indian mobile number';
export const POSTAL_REGEX = /^[1-9][0-9]{5}$/;
export const POSTAL_MESSAGE = 'Enter a valid 6-digit PIN code';

const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email address').max(190, 'Email is too long');
const phone = z.string().trim().regex(PHONE_REGEX, PHONE_MESSAGE);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name is too long'),
    email,
    phone,
    password: z.string().regex(PASSWORD_REGEX, PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: z.string().regex(PASSWORD_REGEX, PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120, 'Full name is too long'),
  phone,
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().regex(PASSWORD_REGEX, PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const addressSchema = z.object({
  label: z.string().trim().max(30, 'Label must be at most 30 characters').optional().or(z.literal('')),
  fullName: z.string().trim().min(2, 'Full name is required').max(120, 'Full name is too long'),
  phone,
  line1: z.string().trim().min(3, 'Address line 1 is required').max(200, 'Too long'),
  line2: z.string().trim().max(200, 'Too long').optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(80, 'Too long'),
  state: z.string().trim().min(2, 'State is required').max(80, 'Too long'),
  postalCode: z.string().trim().regex(POSTAL_REGEX, POSTAL_MESSAGE),
  country: z.string().trim().max(80, 'Too long').optional().or(z.literal('')),
  defaultAddress: z.boolean().optional(),
});
export type AddressValues = z.infer<typeof addressSchema>;

export const reviewSchema = z.object({
  rating: z.number().min(1, 'Please select a rating').max(5, 'Rating must be between 1 and 5'),
  title: z.string().trim().max(150, 'Title must be at most 150 characters').optional().or(z.literal('')),
  comment: z
    .string()
    .trim()
    .min(3, 'Review must be at least 3 characters')
    .max(3000, 'Review must be at most 3000 characters'),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please tell us why you are cancelling').max(300, 'Reason is too long'),
});
export const returnRequestSchema = z.object({
  reason: z.string().min(1, 'Please select a reason'),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe the issue in at least 10 characters')
    .max(1000, 'Description is too long'),
});
