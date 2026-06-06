TrackWork is a work and employee management platform builtfor small bussiness with React 18, Firebase, and Capacitor. It solves real business problems by combining task management with photo verification, shift scheduling with swap requests, real-time team chat, product expiry tracking, document library, and role-based access control — all running on web, iOS, and Android from a single codebase.

Visit Live Site:
https://trackwork-saas.web.app/

Mobile Verision UI:

<a href="https://github.com/user-attachments/assets/57a792fb-1746-4dc7-bb5f-d31bb5a9c00d">
  <img width="10%" alt="2" src="https://github.com/user-attachments/assets/57a792fb-1746-4dc7-bb5f-d31bb5a9c00d" />
</a>

<a href="https://github.com/user-attachments/assets/0974ce49-f4d2-491e-9392-51fe07b8db4d">
  <img width="10%" alt="3" src="https://github.com/user-attachments/assets/0974ce49-f4d2-491e-9392-51fe07b8db4d" />
</a>
<a href="https://github.com/user-attachments/assets/e064e00b-ed1d-4c16-9ea4-6b48085ace63">
  <img width="10%" alt="4" src="https://github.com/user-attachments/assets/e064e00b-ed1d-4c16-9ea4-6b48085ace63" />
</a>

<a href="https://github.com/user-attachments/assets/54a40df7-d4a3-4115-9f0b-06842764b87f">
  <img width="10%" alt="5" src="https://github.com/user-attachments/assets/54a40df7-d4a3-4115-9f0b-06842764b87f" />
</a>

<a href="https://github.com/user-attachments/assets/f89d14bc-885b-4070-b943-fd580e4a76c1">
  <img width="10%" alt="6" src="https://github.com/user-attachments/assets/f89d14bc-885b-4070-b943-fd580e4a76c1" />
</a>

<a href="https://github.com/user-attachments/assets/2b9486c1-3fab-46e3-9194-d55f247016e1">
  <img width="10%" alt="7" src="https://github.com/user-attachments/assets/2b9486c1-3fab-46e3-9194-d55f247016e1" />
</a>

<a href="https://github.com/user-attachments/assets/ec23dd4f-2355-4137-a20b-368403add23f">
  <img width="10%" alt="8" src="https://github.com/user-attachments/assets/ec23dd4f-2355-4137-a20b-368403add23f" />
</a>

<a href="https://github.com/user-attachments/assets/ce9473b1-1d70-431e-b597-444f8125d4ab">
  <img width="10%" alt="1" src="https://github.com/user-attachments/assets/ce9473b1-1d70-431e-b597-444f8125d4ab" />
</a>

### The Problem It Solves

Small businesses struggle with fragmented tools:

-   Employees use WhatsApp for communication (no organization)

-   Managers use spreadsheets for schedules (error-prone)

-   Tasks are tracked via email (gets lost)

-   Product expiry is managed manually (waste and loss)

TrackWork solves ALL of this in one place.

* * * * *

The Complete Feature Set (What It Actually Does)
------------------------------------------------

### 1\. Authentication & Company Onboarding

-   Users sign up with email/password OR Google

-   First user creates a company (becomes admin)

-   Subsequent users join by providing company name

-   Automatic role assignment (admin vs employee)

### 2\. Admin Dashboard

-   Real-time statistics showing total users, tasks, completion rates

-   Interactive charts showing weekly activity

-   Task distribution pie chart

-   Recent activity feed

### 3\. User Management (Admin Only)

-   Add new employees with email + password

-   Toggle roles between admin/employee

-   Delete users (with cascade cleanup)

-   Search/filter employees

### 4\. Task Management System

Creating Tasks:

-   Title, description, priority (low/medium/high/urgent)

-   Due date selection

-   Verification Types (this is unique):

    -   📸 Photo verification - Employee must upload photos

    -   🔢 Numeric value - For temperature, count, measurements

    -   ✅ Yes/No confirmation - Simple checkbox

    -   📝 Text response - Written answers

    -   ✍️ Signature - Digital signature capture

    -   📍 GPS verification - Location check

-   Assign to specific employees OR all employees

-   Bulk assignment

Task Lifecycle:

text

Admin Creates → Employee Submits → Admin Reviews → Approved/Rejected

Employee Submission:

-   Upload photos (up to 10) via camera or gallery

-   Fill numeric values

-   Answer yes/no questions

-   Write text responses

-   Add signature (touch/mouse)

-   Capture location (GPS)

-   Submit for review

Admin Review:

-   View all submissions

-   See photos, responses, signatures, location

-   Approve or reject with feedback

### 5\. Shift Scheduling System

-   Weekly calendar view (Monday-Sunday)

-   Create shifts with:

    -   Employee selection

    -   Date

    -   Start/end time

    -   Position (Cashier, Stock Clerk, etc.)

    -   Location (Main Store, Warehouse, etc.)

-   Edit/delete existing shifts

-   Bulk Schedule Creator - Create shifts for multiple employees across multiple days at once

-   Conflict detection (prevents double-booking)

### 6\. Shift Swap System (Employee-Driven)

Process:

1.  Employee selects their shift to swap

2.  Picks another employee from list

3.  Selects which shift to swap with

4.  Provides reason for swap

5.  Admin approves/rejects

This is a full workflow with state management (pending → approved/rejected).

### 7\. Real-time Team Chat

-   One-on-one private chats

-   Online/offline presence indicators

-   Unread message count badges

-   Message read receipts

-   Automatic chat creation when users message

-   Timestamps and date grouping

-   Scroll to bottom on new messages

-   Emoji support

### 8\. Product Expiry Tracker

Purpose: Track products that expire (inventory, food, supplies)

Features:

-   Add product with:

    -   Name, brand, category

    -   Size/weight, quantity

    -   Expiry date

    -   Location tracking

    -   Barcode (optional)

    -   Multiple photos (up to 10)

-   Auto-calculates days until expiry

-   Color-coded urgency:

    -   🔴 Expired/Expiring Today

    -   🟠 Expiring Tomorrow/3 days

    -   🟡 4-7 days

    -   🔵 8-14 days

    -   🟢 15+ days

-   Actions on products:

    -   Keep on sale

    -   Remove (expired/damaged)

    -   Apply discount

    -   Return to vendor

-   Action history log

-   Excel report generation (4 sheets: Summary, Inventory, Expiring Soon, Actions)

### 9\. Company Library

-   Upload documents (PDFs, images)

-   Central storage for company resources

-   Search by filename

-   Download/delete files

-   Track uploader and timestamp

### 10\. Activity Logging

-   Every user action is logged:

    -   User creation/deletion

    -   Role changes

    -   Task creation/review

    -   Schedule changes

    -   Shift swap approvals

    -   Product actions

-   Filter by type (user/task/system)

-   Search functionality

-   Export to CSV

### 11\. Settings & Personalization

-   Profile Settings:

    -   Change display name

    -   Update phone number

    -   Email is read-only (for security)

-   Password Change:

    -   Current password verification

    -   New password confirmation

    -   Password strength indicator

-   Theme System:

    -   Dark mode

    -   Light mode

    -   System preference

    -   Persists across devices

### 12\. Cross-Platform (The Secret Sauce)

One codebase runs on:

-   🌐 Web browser (responsive desktop)

-   📱 PWA (installable on mobile)

-   📲 iOS app (via Capacitor)

-   🤖 Android app (via Capacitor)

Native features used:

-   Camera access for photos

-   Haptics for feedback

-   Status bar styling

-   Splash screen

-   Touch/mouse signature pad

* * * * *


