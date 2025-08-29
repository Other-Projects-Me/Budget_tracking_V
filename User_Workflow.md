
# User Workflow

**Version:** 1.0  
**Date:** August 27, 2025  

This document outlines the core logic, user roles, and workflows for the **Project Budget Tracking** application.

---

## 1. Core Structure: Projects & Accounts
- A user can create and manage multiple **Projects**. Each project has its own total budget.  
- Each Project can contain multiple **Accounts** (e.g., "Master", "Travel", "Food").  
- The budget for a Project is initially held in its **Master** account and is then distributed to other accounts via internal transfers.  

---

## 2. User Roles & Hierarchy

The system has a three-tier user hierarchy with specific permissions for each role:  

### 2.1. Super Admin  
**Highest Authority:** Has complete control over the entire system.  

**Permissions:**  
- Can create, edit, and delete any Project.  
- Can create, edit, and delete any Account.  
- Can perform any transaction type (Deposit, Withdraw, Pay, Internal Transfer).  
- Can manage all users and their roles.  
- Only the Super Admin can give the final approval to make a user a Project Admin.  
- Can also act as a Project Admin on any project.  

---

### 2.2. Project Admin  
**Role:** Manages one or more assigned Projects.  

**Permissions:**  
- Can manage the details and accounts of their assigned Project(s).  
- Can perform direct financial actions like Pay, Deposit, and Withdraw.  
- Can approve or reject Payment Requests submitted by Account Managers.  
- Can assign users as Account Managers to accounts within their project.  
- Can propose another user to become a Project Admin (requires Super Admin approval).  

**Relationship:** A Project can have multiple Project Admins.  

---

### 2.3. Account Manager  
**Role:** Manages one or more assigned Accounts within a specific Project.  

**Permissions:**  
- Can view the balance and transaction history of their assigned Account(s).  
- Can only request payments or deposits via the "Payment Request" feature.  
- Cannot directly approve transactions or perform direct actions like "Pay" or "Withdraw".  

**Relationship:** An Account can have multiple Account Managers.  

---

## 3. Key Workflows

### 3.1. Payment Request & Approval Flow  

1. **Request:** An Account Manager submits a "Payment Request" (e.g., requesting ₹1000 from "Food" for a "Party"). The request's status is set to **Pending**.  
2. **Review:** A Project Admin (or Super Admin) sees this pending request on their Homescreen.  
3. **Approval:** The Admin clicks **Approve**.  
4. **Execution:**  
   - The Payment Request status changes to **Approved**.  
   - The requested amount (e.g., ₹1000) is deducted from the source account’s balance.  
   - A new record is created in the **Transactions** table with type "Withdrawal" or "Payment", logging the expense permanently.  
5. **Rejection:** If the Admin clicks **Reject**, the request status changes to **Rejected**, and no financial transaction occurs.  

---

### 3.2. Feature Visibility  
- The **Payment Request** form on the Homescreen is primarily for Account Managers.  
- The **Pay**, **Deposit**, and **Withdraw** forms are visible and usable only by Project Admins and the Super Admin.  

---
