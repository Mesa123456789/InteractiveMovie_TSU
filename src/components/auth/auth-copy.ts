/**
 * Thai wording for the messages that the sign-in actions return. The actions stay as they are;
 * a message without an entry is shown unchanged.
 */
const thai: Record<string, string | undefined> = {
  "Authentication is unavailable. Please try again later.": "ระบบบัญชียังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง",
  "Your player profile could not be loaded. Please try again later.": "โหลดโปรไฟล์ผู้เล่นไม่สำเร็จ กรุณาลองใหม่ภายหลัง",
  "Enter a valid email address and password.": "กรุณากรอกอีเมลและรหัสผ่านให้ถูกต้อง",
  "Verify your email address before signing in.": "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ",
  "The email or password is incorrect.": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "Enter a password with at least 6 characters.": "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร",
  "Passwords do not match.": "รหัสผ่านทั้งสองช่องไม่ตรงกัน",
  "Enter a valid email address.": "กรุณากรอกอีเมลให้ถูกต้อง",
  "Choose a stronger password.": "รหัสผ่านนี้เดาง่ายเกินไป กรุณาตั้งใหม่",
  "Registration could not be completed. Try again in a moment.": "สร้างบัญชีไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  "We could not request a reset link right now. Try again in a moment.": "ส่งลิงก์ตั้งรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  "If an account exists for that email address, a reset link will arrive shortly.": "หากอีเมลนี้มีบัญชีอยู่ ลิงก์ตั้งรหัสผ่านใหม่จะส่งไปถึงในไม่ช้า",
  "This link is invalid or has expired. Request a fresh link to continue.": "ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่",
  "This link is invalid or has expired. Request a new reset link or return to sign in.": "ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่ หรือกลับไปเข้าสู่ระบบ",
  "Choose a password different from your current one.": "กรุณาใช้รหัสผ่านที่ไม่ซ้ำกับรหัสเดิม",
  "We could not update your password. Try again or request a fresh reset link.": "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองใหม่หรือขอลิงก์ใหม่",
  "Your account is ready. Sign in to continue.": "สร้างบัญชีเรียบร้อยแล้ว เข้าสู่ระบบเพื่อไปต่อ",
  "If this address can be registered, a verification link will arrive shortly.": "หากอีเมลนี้ใช้สมัครได้ ลิงก์ยืนยันจะส่งไปถึงในไม่ช้า",
  "Your email is verified. Sign in to continue.": "ยืนยันอีเมลเรียบร้อยแล้ว เข้าสู่ระบบเพื่อไปต่อ",
  "Your password has been updated. Sign in with your new password.": "เปลี่ยนรหัสผ่านแล้ว เข้าสู่ระบบด้วยรหัสใหม่ได้เลย",
  "Please read and accept how your information will be used.": "กรุณาอ่านและยอมรับการใช้ข้อมูล",
  "Choose an avatar.": "กรุณาเลือกรูปประจำตัว",
  "We could not save your profile. Your answers are still here. Please try again.": "บันทึกโปรไฟล์ไม่สำเร็จ ข้อมูลที่กรอกยังอยู่ กรุณาลองใหม่",
};

export const authCopy = (message: string) => (Object.hasOwn(thai, message) && thai[message]) || message;
