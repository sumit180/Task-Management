<x-mail::message>
# Password Reset Request

You are receiving this email because we received a password reset request for your account.

Your verification OTP code is:
<h2 style="font-size: 28px; font-weight: 800; letter-spacing: 4px; text-align: center; color: #4f46e5; margin: 20px 0;">{{ $otp }}</h2>

This OTP code will expire in 10 minutes. If you did not request a password reset, no further action is required.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
