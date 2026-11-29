# ☁️ V-Smile (Vajira Smile) — Digital Front Door เพื่อสุขภาวะทางใจ
## มหาวิทยาลัยนวมินทราธิราช (Navamindradhiraj University - NMU)

> **ศูนย์บริการสุขภาพจิตและนัดหมาย "ศูนย์ศุภระ" มหาวิทยาลัยนวมินทราธิราช**  
> **Figma Design Canvas:** [เปิดดูไฟล์งานบน Figma](https://www.figma.com/design/ZW1OI1Mhahi3aGfbY1ABBJ)

---

## 🌟 ฟังก์ชันหลักของระบบ (Features)

1. **Quick Anonymous Assessment (คัดกรอง 4 มิติ มาตรฐานสากล):**
   * **ST-5:** ประเมินความเครียด (5 ข้อ)
   * **WHO-5:** สุขภาวะทางใจและภาวะเสี่ยงซึมเศร้า (5 ข้อ)
   * **CBI:** ภาวะหมดไฟในการเรียน/ทำงาน (6 ข้อ)
   * **GAD-7:** ภาวะวิตกกังวลทั่วไป (7 ข้อ)
   * *หมายเหตุ:* คำนวณคะแนนบนเบราว์เซอร์ผู้ใช้ทันที (Client-side) ปลอดภัย 100% ตามมาตรฐาน PDPA
2. **Interactive Relief Toolkit (กล่องฝึกหายใจคลายเครียด):**
   * แอนิเมชันนำหายใจ **Box Breathing (4-4-4-4)** ปรับจังหวะชีพจรและคืนสมาธิ พร้อมน้อง V-Smile นำฝึก
3. **Pre-Visit Summary Card (การ์ดสรุปผล PNG):**
   * สร้างภาพการ์ดสรุปผลรหัสสุ่ม `#V-XXXX` อัตโนมัติด้วย HTML5 Canvas
   * รองรับการบันทึกภาพ PNG และปุ่มแชร์เข้า LINE สำหรับนำไปยื่นให้เจ้าหน้าที่ศูนย์ศุภระ
4. **Smart Booking & Soft Crisis Alert:**
   * แถบแจ้งเตือนความห่วงใยเมื่อคะแนนมีความเสี่ยง พร้อมปุ่มโทรด่วน **สายด่วนสุขภาพจิต 1323** และ **เบอร์ศูนย์ศุภระ NMU**
   * ฟอร์มนัดหมายออนไลน์ (On-site หรือ Private Video Call)
5. **De-Stigma FAQ & สิทธิผู้ป่วย:**
   * ไขข้อข้องใจเรื่องการรักษาความลับทางการแพทย์และขั้นตอนการดูแล

---

## 🚀 วิธีการรันโปรเจกต์ (Quick Start)

### 1. ติดตั้ง Dependencies (ทำครั้งแรก)
```bash
cmd /c "npm install"
```

### 2. รันโหมด Development (เปิดทดสอบบนเครื่อง)
```bash
cmd /c "npm run dev"
```
เปิดเบราว์เซอร์ไปที่: `http://localhost:5173`

### 3. Build สำหรับ Deploy (Production Build)
```bash
cmd /c "npm run build"
```
โฟลเดอร์ `dist/` สามารถนำไป Deploy ขึ้น **Vercel / GitHub Pages / Netlify** ได้ทันทีโดยไม่มีค่าใช้จ่าย (0 บาท)

---

## 🎨 สไตล์การออกแบบ (Design Theme)
* **Theme:** Mascot-Driven & Warm Pastel
* **Mascot:** "น้อง V-Smile" (น้องก้อนเมฆนุ่มฟูสีครีม-ขาว แก้มชมพูระเรื่อ ยิ้มแย้ม) ใน 5 สถานะอารมณ์
* **สีหลัก:** 
  * Primary: Vajira Sky Blue (`#0284C7`)
  * Accent: Sunny Butter Yellow (`#F59E0B`)
  * Wellness: Healing Sage Mint (`#10B981`)
  * Care/Alert: Blossom Peach Rose (`#F43F5E`)
  * Background: Warm Milk Cream (`#FFFDF9`)
