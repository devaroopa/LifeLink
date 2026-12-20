require("dotenv").config();
const express = require("express");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
// Gmail Email Configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
transporter.verify((error, success) => {
    if (error) {
        console.error("Gmail SMTP connection error:", error);
    } else {
        console.log("Gmail SMTP server is ready to send messages");
    }
});
const cors = require("cors");
const path = require("path");
const db = require("./database");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
// Session Middleware
app.use(session({
    secret: "lifelink-secret-key-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));
app.use(express.static(__dirname));

// Home API
app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        message: "LifeLink Backend Connected Successfully!"
    });
});

app.get("/test-route", (req, res) => {
    res.send("TEST ROUTE WORKING");
});

// Create Help Request
app.post("/api/help-requests", requireLogin, (req, res) => {
    const { help_type, description, location } = req.body;
    const userId = req.session.user.id;

    if (!help_type || !description || !location) {
        return res.status(400).json({
            success: false,
            message: "Please fill all required fields."
        });
    }

    try {
        const result = db.prepare(`
            INSERT INTO help_requests
            (user_id, help_type, description, location)
            VALUES (?, ?, ?, ?)
        `).run(userId, help_type, description, location);

        res.status(201).json({
            success: true,
            message: "Help request saved successfully!",
            requestId: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to save help request."
        });
    }
});

// Volunteer Registration API
app.post("/api/volunteers", requireLogin, (req, res) => {
    const { name, email, phone, skills, availability } = req.body;

    if (!name || !email || !phone || !skills || !availability) {
        return res.status(400).json({
            success: false,
            message: "Please fill all required fields."
        });
    }

    try {
        const result = db.prepare(`
            INSERT INTO volunteers (user_id, name, email, phone, skills, availability)
VALUES (?, ?, ?, ?, ?, ?)
        `).run(
           userId,
name.trim(),
email.trim().toLowerCase(),
phone.trim(),
skills.trim(),
availability
        );

        res.json({
            success: true,
            message: "Volunteer registered successfully!",
            volunteerId: result.lastInsertRowid
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to register volunteer."
        });
    }
});

// User Registration API
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        const existingUser = db.prepare(
            "SELECT id, email FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))"
        ).get(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = db.prepare(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)"
        ).run(name, email, hashedPassword, "user");

        res.status(201).json({
            success: true,
            message: "Registration successful!",
            userId: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
});

// User Login API
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const user = db.prepare(
            "SELECT id, name, email, password, role FROM users WHERE email = ?"
        ).get(email.trim());

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Create User Session
req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
};

        res.json({
            success: true,
            message: "Login successful!",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
});

// User Logout API
app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            success: true,
            message: "Logout successful!"
        });
    });
});

// Check Current User API
app.get("/api/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Not logged in."
        });
    }

    res.json({
        success: true,
        user: req.session.user
    });
});

// Authentication Middleware
function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please login to continue."
        });
    }

    next();
}

// Admin Authentication Middleware
function requireAdmin(req, res, next) {
    if (!req.session.user || req.session.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required."
        });
    }

    next();
}

// Get Volunteer Statistics
app.get("/api/volunteers/stats", requireLogin, (req, res) => {
    try {
        const total = db.prepare(
            "SELECT COUNT(*) AS count FROM volunteers"
        ).get().count;

        const available = db.prepare(
            "SELECT COUNT(*) AS count FROM volunteers WHERE availability = ?"
        ).get("Available").count;

        const unavailable = db.prepare(
            "SELECT COUNT(*) AS count FROM volunteers WHERE availability = ?"
        ).get("Not Available").count;

        res.json({
            success: true,
            total: total,
            available: available,
            unavailable: unavailable
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to load volunteer statistics."
        });
    }
});

// Get All Help Requests
app.get("/api/help-requests", requireLogin, (req, res) => {
    try {
        let requests;

        if (req.session.user.role === "admin") {
            requests = db.prepare(`
                SELECT * FROM help_requests
                ORDER BY id DESC
            `).all();
        } else {
            requests = db.prepare(`
                SELECT * FROM help_requests
                WHERE user_id = ?
                ORDER BY id DESC
            `).all(req.session.user.id);
        }

        res.json({
            success: true,
            requests: requests
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch requests."
        });
    }
});

// Update Help Request Status
app.put("/api/help-requests/:id/status", requireAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const allowedStatuses = ["Pending", "Completed"];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid status"
        });
    }

    try {
        const result = db.prepare(
            "UPDATE help_requests SET status = ? WHERE id = ?"
        ).run(status, id);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Request not found"
            });
        }

        res.json({
            success: true,
            message: "Request status updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

// Delete Help Request
app.delete("/api/help-requests/:id", requireAdmin, (req, res) => {
    const { id } = req.params;

    try {
        const result = db.prepare(
            "DELETE FROM help_requests WHERE id = ?"
        ).run(id);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Request not found"
            });
        }

        res.json({
            success: true,
            message: "Help request deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

// Update User Profile API
app.put("/api/profile", requireLogin, (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name is required."
            });
        }

        const updatedName = name.trim();

        db.prepare(
            "UPDATE users SET name = ? WHERE id = ?"
        ).run(updatedName, req.session.user.id);

        req.session.user.name = updatedName;

        res.json({
            success: true,
            message: "Profile updated successfully!",
            name: updatedName
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to update profile."
        });
    }
});

// Forgot Password - Send OTP API
app.post("/api/forgot-password", async (req, res) => {
    
    try {
        const { email } = req.body;

        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Email is required."
            });
        }

        const user = db.prepare(
            "SELECT id, email FROM users WHERE email = ?"
        ).get(email.trim());
        
        if (user) {
            const otp = crypto.randomInt(100000, 1000000).toString();

            const otpHash = await bcrypt.hash(otp, 10);

            db.prepare(
                "DELETE FROM password_resets WHERE user_id = ?"
            ).run(user.id);

            db.prepare(`
                INSERT INTO password_resets
                (user_id, otp_hash, expires_at)
                VALUES (?, ?, ?)
            `).run(user.id, otpHash, Date.now() + 10 * 60 * 1000);

            try {
                await transporter.sendMail({
                    from: process.env.EMAIL_USER,
                    to: user.email,
                    subject: "LifeLink Password Reset OTP",
                    text: `Your LifeLink password reset OTP is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`
                });
                
            } catch (emailError) {
                db.prepare(
                    "DELETE FROM password_resets WHERE user_id = ?"
                ).run(user.id);
                console.error("Password reset email error:", emailError);
                throw emailError;
            }
        }

        res.json({
            success: true,
            message: "If the email is registered, a password reset OTP has been sent."
        });

    } catch (error) {
        console.error("Forgot password error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to process password reset request."
        });
    }
});

// Change Password API
app.put("/api/change-password", requireLogin, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters."
            });
        }

        const user = db.prepare(
            "SELECT password FROM users WHERE id = ?"
        ).get(req.session.user.id);

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        db.prepare(
            "UPDATE users SET password = ? WHERE id = ?"
        ).run(hashedPassword, req.session.user.id);

        res.json({
            success: true,
            message: "Password changed successfully!"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to change password."
        });
    }
});

// Verify OTP and Reset Password API
app.post("/api/reset-password", async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        const user = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(email.trim());

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP."
            });
        }

        const reset = db.prepare(
            "SELECT * FROM password_resets WHERE user_id = ?"
        ).get(user.id);

        if (!reset || Date.now() > reset.expires_at) {
            return res.status(400).json({
                success: false,
                message: "OTP is invalid or expired. Request a new OTP."
            });
        }

        if (reset.attempts >= 5) {
            db.prepare(
                "DELETE FROM password_resets WHERE user_id = ?"
            ).run(user.id);

            return res.status(429).json({
                success: false,
                message: "Too many attempts. Request a new OTP."
            });
        }

        const validOTP = await bcrypt.compare(otp, reset.otp_hash);

        if (!validOTP) {
            db.prepare(
                "UPDATE password_resets SET attempts = attempts + 1 WHERE user_id = ?"
            ).run(user.id);

            return res.status(400).json({
                success: false,
                message: "Incorrect OTP."
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        db.prepare(
            "UPDATE users SET password = ? WHERE id = ?"
        ).run(hashedPassword, user.id);

        db.prepare(
            "DELETE FROM password_resets WHERE user_id = ?"
        ).run(user.id);

        res.json({
            success: true,
            message: "Password reset successfully!"
        });

    } catch (error) {
        console.error("Password reset error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to reset password."
        });
    }
});

// Add Emergency Contact API
app.post("/api/emergency-contacts", requireLogin, (req, res) => {
    try {
        const {
            contactName,
            phone,
            relationship,
            smsConsent
        } = req.body;

        if (!contactName || !contactName.trim() || !phone || !phone.trim()) {
            return res.status(400).json({
                success: false,
                message: "Contact name and phone are required."
            });
        }

        const consentValue = smsConsent === true ? 1 : 0;

        const result = db.prepare(`
            INSERT INTO emergency_contacts
            (user_id, contact_name, phone, relationship, sms_consent)
            VALUES (?, ?, ?, ?, ?)
        `).run(
            req.session.user.id,
            contactName.trim(),
            phone.trim(),
            relationship ? relationship.trim() : "",
            consentValue
        );

        res.json({
            success: true,
            message: "Emergency contact added successfully!",
            contactId: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to add emergency contact."
        });
    }
});

// Get Emergency Contacts API
app.get("/api/emergency-contacts", requireLogin, (req, res) => {
    try {
        const contacts = db.prepare(`
            SELECT
                id,
                contact_name,
                phone,
                relationship,
                sms_consent,
                created_at
            FROM emergency_contacts
            WHERE user_id = ?
            ORDER BY id DESC
        `).all(req.session.user.id);

        res.json({
            success: true,
            contacts: contacts
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to load emergency contacts."
        });
    }
});

// Delete Emergency Contact API
app.delete("/api/emergency-contacts/:id", requireLogin, (req, res) => {
    try {
        const contactId = Number(req.params.id);

        if (!Number.isInteger(contactId) || contactId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid contact ID."
            });
        }

        const result = db.prepare(`
            DELETE FROM emergency_contacts
            WHERE id = ? AND user_id = ?
        `).run(contactId, req.session.user.id);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Emergency contact not found."
            });
        }

        res.json({
            success: true,
            message: "Emergency contact deleted successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to delete emergency contact."
        });
    }
});

// Update Emergency Contact API
app.put("/api/emergency-contacts/:id", requireLogin, (req, res) => {
    try {
        const contactId = Number(req.params.id);
        const { contactName, phone, relationship } = req.body;

        if (!Number.isInteger(contactId) || contactId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid contact ID."
            });
        }

        if (!contactName || !contactName.trim() || !phone || !phone.trim()) {
            return res.status(400).json({
                success: false,
                message: "Contact name and phone are required."
            });
        }

        const result = db.prepare(`
            UPDATE emergency_contacts
            SET contact_name = ?, phone = ?, relationship = ?
            WHERE id = ? AND user_id = ?
        `).run(
            contactName.trim(),
            phone.trim(),
            relationship ? relationship.trim() : "",
            contactId,
            req.session.user.id
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Emergency contact not found."
            });
        }

        res.json({
            success: true,
            message: "Emergency contact updated successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to update emergency contact."
        });
    }
});

// Emergency SMS Test Mode
async function sendEmergencySMS(phone, message) {

    if (process.env.SMS_MODE === "mock") {

        console.log("========== SMS TEST MODE ==========");
        console.log("To:", phone);
        console.log("Message:", message);
        console.log("Status: SIMULATED - NOT DELIVERED");
        console.log("===================================");

        return {
            success: true,
            mode: "mock",
            message: "SMS simulated successfully. Not actually delivered."
        };
    }

    throw new Error("SMS provider is not configured.");
}

// Emergency SMS Test API
app.post("/api/emergency-sms-test", requireLogin, async (req, res) => {
    try {
        if (process.env.SMS_MODE !== "mock") {
            return res.status(503).json({
                success: false,
                message: "SMS test mode is not enabled."
            });
        }

        const contacts = db.prepare(`
            SELECT contact_name, phone
            FROM emergency_contacts
            WHERE user_id = ? AND sms_consent = 1
        `).all(req.session.user.id);

        if (contacts.length === 0) {
            return res.json({
                success: true,
                message: "No contacts have granted SMS permission.",
                simulatedCount: 0
            });
        }

        for (const contact of contacts) {
            await sendEmergencySMS(
                contact.phone,
                "LifeLink TEST ALERT: This is a simulated emergency SMS. No real message was sent."
            );
        }

        res.json({
            success: true,
            message: "SMS test completed. Messages were simulated only.",
            simulatedCount: contacts.length
        });

    } catch (error) {
        console.error("Emergency SMS test error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to complete SMS test."
        });
    }
});

// Admin Dashboard Statistics API
app.get("/api/admin/stats", requireAdmin, (req, res) => {
    try {
        const totalUsers = db.prepare(
            "SELECT COUNT(*) AS count FROM users"
        ).get().count;

        const totalRequests = db.prepare(
            "SELECT COUNT(*) AS count FROM help_requests"
        ).get().count;

        const pendingRequests = db.prepare(
            "SELECT COUNT(*) AS count FROM help_requests WHERE status = 'Pending'"
        ).get().count;

        const completedRequests = db.prepare(
            "SELECT COUNT(*) AS count FROM help_requests WHERE status = 'Completed'"
        ).get().count;

        const totalVolunteers = db.prepare(
            "SELECT COUNT(*) AS count FROM volunteers"
        ).get().count;

        res.json({
            success: true,
            totalUsers,
            totalRequests,
            pendingRequests,
            completedRequests,
            totalVolunteers
        });

    } catch (error) {
        console.error("Admin stats error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load admin statistics."
        });
    }
});

// Admin Help Requests API
app.get("/api/admin/help-requests", requireAdmin, (req, res) => {
    try {
        const requests = db.prepare(`
            SELECT
                help_requests.id,
                help_requests.help_type,
                help_requests.description,
                help_requests.location,
                help_requests.status,
                help_requests.created_at,
                users.name AS user_name,
                users.email AS user_email
            FROM help_requests
            LEFT JOIN users
            ON help_requests.user_id = users.id
            ORDER BY help_requests.id DESC
        `).all();

        res.json({
            success: true,
            requests
        });

    } catch (error) {
        console.error("Admin help requests error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load admin help requests."
        });
    }
});

// Admin Users API
app.get("/api/admin/users", requireAdmin, (req, res) => {
    try {
        const users = db.prepare(`
            SELECT id, name, email, role, created_at
            FROM users
            ORDER BY id DESC
        `).all();

        res.json({
            success: true,
            users
        });

    } catch (error) {
        console.error("Admin users error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load admin users."
        });
    }
});

// Admin Volunteers API
app.get("/api/admin/volunteers", requireAdmin, (req, res) => {
    try {
        const volunteers = db.prepare(`
            SELECT id, user_id, name, email, phone, skills, availability
            FROM volunteers
            ORDER BY id DESC
        `).all();

        res.json({
            success: true,
            volunteers
        });

    } catch (error) {
        console.error("Admin volunteers error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load admin volunteers."
        });
    }
});

// Admin Volunteer Edit API

app.put("/api/admin/volunteers/:id", requireAdmin, (req, res) => {
    try {
        const { name, email, phone, skills, availability } = req.body;
        const volunteerId = req.params.id;

        if (!name || !email || !phone || !skills || !availability) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields."
            });
        }

        const result = db.prepare(`
            UPDATE volunteers
            SET name = ?,
                email = ?,
                phone = ?,
                skills = ?,
                availability = ?
            WHERE id = ?
        `).run(
            name.trim(),
            email.trim().toLowerCase(),
            phone.trim(),
            skills.trim(),
            availability,
            volunteerId
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Volunteer not found."
            });
        }

        res.json({
            success: true,
            message: "Volunteer updated successfully."
        });

    } catch (error) {
        console.error("Admin volunteer update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update volunteer."
        });
    }
});

// Admin Volunteer Delete API
app.delete("/api/admin/volunteers/:id", requireAdmin, (req, res) => {
    try {
        const volunteerId = req.params.id;

        const result = db.prepare(`
            DELETE FROM volunteers
            WHERE id = ?
        `).run(volunteerId);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Volunteer not found."
            });
        }

        res.json({
            success: true,
            message: "Volunteer deleted successfully."
        });

    } catch (error) {
        console.error("Admin volunteer delete error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete volunteer."
        });
    }
});

// Admin Help Request Status Update API
app.put("/api/admin/help-requests/:id/status", requireAdmin, (req, res) => {
    try {
        const { status } = req.body;
        const requestId = req.params.id;

        const allowedStatuses = ["Pending", "Completed"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status."
            });
        }

        const result = db.prepare(`
            UPDATE help_requests
            SET status = ?
            WHERE id = ?
        `).run(status, requestId);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Help request not found."
            });
        }

        res.json({
            success: true,
            message: "Help request status updated successfully."
        });

    } catch (error) {
        console.error("Admin request status error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update help request status."
        });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`LifeLink running at http://localhost:${PORT}`);
});