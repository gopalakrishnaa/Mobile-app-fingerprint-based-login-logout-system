# SiteSafe Attendance System

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

## 🏗️ Overview
**SiteSafe Attendance** is a modern, mobile-first web application designed to streamline worker attendance tracking at construction sites. It replaces manual registers with a secure, digital solution that combines simulated biometric authentication with geolocation verification.

## 🎯 Goal
The primary goal of this project is to eliminate proxy attendance and ensure accurate payroll calculation for daily wage workers in the construction industry. It aims to provide site supervisors with real-time visibility into workforce presence and automate daily reporting using AI.

## ✨ Key Features

### 🛡️ Secure Attendance
- **Simulated Biometric Scanner**: A "Press & Hold" interface that mimics fingerprint scanning for check-in and check-out.
- **Geolocation Fencing**: Verifies that the worker is physically present within the construction site radius before accepting attendance.

### 👥 Worker Management
- **Digital Profiles**: Manage worker details including roles (Supervisor, Mason, General), daily wages, and KYC status.
- **Onboarding**: Easy registration form for new workers with instant "KYC Verification" simulation.

### 📊 Admin Dashboard
- **Live Activity Feed**: Real-time log of worker check-ins and check-outs.
- **Payroll Overview**: Instant calculation of daily estimated payouts based on active workers.
- **AI-Powered Reports**: Uses **Google Gemini** to generate daily site summary reports, highlighting attendance trends and compliance gaps.

## 🛠️ Tech Stack
- **Frontend**: React, Vite, TypeScript
- **Styling**: Tailwind CSS (Vanilla CSS approach)
- **AI Integration**: Google Gemini API
- **State Management**: React Hooks

## 🚀 Run Locally

**Prerequisites:** Node.js installed.

1. **Clone the repository**
   ```bash
   git clone https://github.com/gopalakrishnaa/Mobile-app-fingerprint-based-login-logout-system.git
   cd Mobile-app-fingerprint-based-login-logout-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment**
   Create a `.env.local` file in the root directory and add your Gemini API key:
   ```env
   VITE_GEMINI_API_KEY=your_api_key_here
   ```

4. **Run the app**
   ```bash
   npm run dev
   ```
