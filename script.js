// LifeLink JavaScript


// Sidebar Section Navigation
function showSection(sectionId) {

    const sections = document.querySelectorAll(
        ".dashboard-main > section"
    );

    sections.forEach(section => {
        section.style.display = "none";
    });

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.style.display = "block";
    }

    // Highlight selected sidebar menu
    const menuButtons = document.querySelectorAll(".sidebar-menu button");

    menuButtons.forEach(button => {
        button.classList.remove("active");
    });

    menuButtons.forEach(button => {
        if (button.getAttribute("onclick") === `showSection('${sectionId}')`) {
            button.classList.add("active");
        }
    });
}

// Login Navigation
function showLogin() {
    showSection("login");
}

// Request Help Navigation
function showHelp() {
    showSection("request-help");
}

// Volunteer Navigation
function showVolunteer() {
    showSection("volunteer");
}

// Show Home when dashboard loads
document.addEventListener("DOMContentLoaded", function () {
    showSection("home");
});



// Help Request Form
const helpForm = document.getElementById("helpForm");

if (helpForm) {
    helpForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("formMessage");

        const help_type = document.getElementById("helpType").value;
        const description = document.getElementById("description").value.trim();
        const location = document.getElementById("location").value.trim();

        message.textContent = "Submitting your request...";

        try {
            const response = await fetch("/api/help-requests", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    help_type,
                    description,
                    location
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Request failed");
            }

            message.style.color = "green";
            message.textContent =
                "Success! Your request ID is " + result.requestId;

            helpForm.reset();
            loadDashboard();

        } catch (error) {
            document.querySelector(".volunteer-dashboard .refresh-btn").textContent = "🔄 Refresh Volunteer Stats";
            message.style.color = "red";
            message.textContent =
                "Error: " + error.message;
        }
    });
}

// Website Loaded
console.log("LifeLink Application Loaded Successfully!");

// Load Help Requests Dashboard

async function loadDashboard() {
    const requestsList = document.getElementById("requestsList");
    const totalRequests = document.getElementById("totalRequests");
    const loginResponse = await fetch("/api/me");

if (!loginResponse.ok) {
    document.getElementById("requestsList").textContent =
        "Please login to view help requests.";
    return;
}

    try {
        const response = await fetch("/api/help-requests");
        const result = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load requests");
        }

        const requests = result.requests;

const filterValue = document.getElementById("helpFilter")?.value || "All";

const filteredRequests = filterValue === "All"
    ? requests
    : requests.filter(request => request.help_type === filterValue);

        document.getElementById("totalRequests").textContent = requests.length;

document.getElementById("emergencyRequests").textContent =
    requests.filter(request => request.help_type === "Emergency Assistance").length;

document.getElementById("bloodRequests").textContent =
    requests.filter(request => request.help_type === "Blood Donation").length;

document.getElementById("foodRequests").textContent =
    requests.filter(request => request.help_type === "Food Support").length;

       if (filteredRequests.length === 0) {
            requestsList.innerHTML = "<p>No help requests yet.</p>";
            return;
        }

        requestsList.innerHTML = filteredRequests.map(request => `
            <div class="request-card">
                <h3>${request.help_type}</h3>
                <p><strong>Description:</strong> ${request.description}</p>
                <p><strong>Location:</strong> ${request.location}</p>
                <p><strong>Status:</strong></p>

<select
    class="status-select"
    onchange="updateRequestStatus(${request.id}, this.value)"
>
    <option value="Pending" ${request.status === "Pending" ? "selected" : ""}>
        Pending
    </option>
    <option value="Completed" ${request.status === "Completed" ? "selected" : ""}>
        Completed
    </option>
</select>

                <p><strong>Request ID:</strong> ${request.id}</p>


<button
    class="delete-btn"
    onclick="deleteRequest(${request.id})"
>
    🗑️ Delete Request
</button>

<p><strong>Date:</strong> ${new Date(request.created_at).toLocaleString("en-IN")}</p>

            </div>
        `).join("");

    } catch (error) {
        requestsList.textContent = "Unable to load help requests.";
        console.error(error);
    }
}

// Update Help Request Status
async function updateRequestStatus(id, status) {
    try {
        const response = await fetch(`/api/help-requests/${id}/status`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Status update failed");
        }

        alert("Request status updated successfully!");

        loadDashboard();

    } catch (error) {
        alert("Error: " + error.message);
    }
}

// Delete Help Request
async function deleteRequest(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this help request?"
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(`/api/help-requests/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Delete failed");
        }

        alert("Help request deleted successfully!");

        loadDashboard();

    } catch (error) {
        alert("Error: " + error.message);
    }
}

// Login Form
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("loginMessage");

        const loginData = {
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value
        };

        message.textContent = "Logging in...";

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Login failed.");
            }

            message.textContent = "Welcome, " + result.user.name + "! " + result.message;

await checkLoginStatus();
await loadAdminDashboard();
showSection("home");
await loadUserProfile();
await loadDashboard();

loginForm.reset();
            loginForm.reset();

        } catch (error) {
            message.textContent = "Error: " + error.message;
        }
    });
}

// Volunteer Registration Form
const volunteerForm = document.getElementById("volunteerForm");

if (volunteerForm) {
    volunteerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("volunteerMessage");

        const volunteerData = {
            name: document.getElementById("volunteerName").value,
            email: document.getElementById("volunteerEmail").value,
            phone: document.getElementById("volunteerPhone").value,
            skills: document.getElementById("volunteerSkills").value,
            availability: document.getElementById("volunteerAvailability").value
        };

        message.textContent = "Registering...";

        try {
            const response = await fetch("/api/volunteers", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(volunteerData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            message.textContent = result.message;
            volunteerForm.reset();
            await loadVolunteerStats();

        } catch (error) {
            message.textContent = "Error: " + error.message;
        }
    });
}

// Load Volunteer Statistics
async function loadVolunteerStats() {
    const loginResponse = await fetch("/api/me");

if (!loginResponse.ok) {
    document.getElementById("totalVolunteers").textContent = "Login required";
    document.getElementById("availableVolunteers").textContent = "-";
    document.getElementById("unavailableVolunteers").textContent = "-";
    return;
}
    try {
        document.querySelector(".volunteer-dashboard .refresh-btn").textContent = "⏳ Loading...";
        await new Promise(resolve => setTimeout(resolve, 1000));
        const response = await fetch("/api/volunteers/stats");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load volunteer statistics.");
        }

        document.getElementById("totalVolunteers").textContent = result.total;
        document.getElementById("availableVolunteers").textContent = result.available;
        document.getElementById("unavailableVolunteers").textContent = result.unavailable;
        document.querySelector(".volunteer-dashboard .refresh-btn").textContent = "🔄 Refresh Volunteer Stats";

    } catch (error) {
        console.error("Volunteer stats error:", error);
    }
}

// Check Login Status
    // Load User Profile
async function loadUserProfile() {
    try {
        const response = await fetch("/api/me");
        const result = await response.json();

        if (response.ok && result.success) {
            document.getElementById("profileName").textContent =
                result.user.name;

            document.getElementById("profileEmail").textContent =
                result.user.email;

            document.getElementById("profileRole").textContent =
                result.user.role;
        } else {
            document.getElementById("profileName").textContent = "Please login";
            document.getElementById("profileEmail").textContent = "-";
            document.getElementById("profileRole").textContent = "-";
        }
    } catch (error) {
        console.error("Profile loading error:", error);
    }
}
// Edit Profile Function
async function editProfile() {
    const newName = prompt("Enter your new name:");

    if (!newName || !newName.trim()) {
        return;
    }

    try {
        const response = await fetch("/api/profile", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: newName.trim()
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Profile update failed.");
        }

        alert("Profile updated successfully!");

        await loadUserProfile();

    } catch (error) {
        alert("Error: " + error.message);
    }
}


async function checkLoginStatus() {
    try {
        const response = await fetch("/api/me");
        const result = await response.json();

        const loginBtn = document.getElementById("loginBtn");
        const logoutBtn = document.getElementById("logoutBtn");
        const adminMenuBtn = document.getElementById("adminMenuBtn");

        if (response.ok && result.success) {
            console.log("Logged in as:", result.user.name);

            loginBtn.style.display = "none";
            logoutBtn.style.display = "block";

            if (result.user.role === "admin") {
                adminMenuBtn.style.display = "block";
            } else {
                adminMenuBtn.style.display = "none";
            }

        } else {
            console.log("User is not logged in.");

            loginBtn.style.display = "block";
            logoutBtn.style.display = "none";
            adminMenuBtn.style.display = "none";
        }

    } catch (error) {
        console.error("Login status check failed:", error);
    }
}


// Logout Function
async function logoutUser() {
    try {
        const response = await fetch("/api/logout", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert("Logout successful!");
        await checkLoginStatus();
        await loadUserProfile();

document.getElementById("requestsList").textContent =
    "Please login to view help requests.";

document.getElementById("totalRequests").textContent = "0";
document.getElementById("emergencyRequests").textContent = "0";
document.getElementById("bloodRequests").textContent = "0";
document.getElementById("foodRequests").textContent = "0";

document.getElementById("totalVolunteers").textContent = "0";
document.getElementById("availableVolunteers").textContent = "0";
document.getElementById("unavailableVolunteers").textContent = "0";

        document.getElementById("admin-dashboard").style.display = "none";

showSection("login");

await checkLoginStatus();

    } catch (error) {
        alert("Logout Error: " + error.message);
    }
}

// User Registration Form
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("registerMessage");

        const userData = {
            name: document.getElementById("registerName").value.trim(),
            email: document.getElementById("registerEmail").value.trim(),
            password: document.getElementById("registerPassword").value
        };

        message.textContent = "Creating account...";

        try {
            const response = await fetch("/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(userData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Registration failed.");
            }

            message.textContent = result.message;
            registerForm.reset();

        } catch (error) {
            message.textContent = "Error: " + error.message;
        }
    });
}

// Load dashboard when page opens
loadDashboard();
loadVolunteerStats();
checkLoginStatus();
loadUserProfile();

async function loadAdminDashboard() {
    const dashboard = document.getElementById("admin-dashboard");
    const message = document.getElementById("adminDashboardMessage");

    try {
        const response = await fetch("/api/me");
        const userResult = await response.json();

        if (!response.ok || !userResult.success ||
            userResult.user.role !== "admin") {
            dashboard.style.display = "none";
            return;
        }

        dashboard.style.display = "block";
        document.getElementById("adminName").textContent =
    userResult.user.name;
        message.textContent = "Loading admin statistics...";

        const statsResponse = await fetch("/api/admin/stats");
        const stats = await statsResponse.json();

        if (!statsResponse.ok || !stats.success) {
            throw new Error(stats.message || "Unable to load statistics.");
        }

        document.getElementById("adminTotalUsers").textContent =
            stats.totalUsers;

        document.getElementById("adminTotalRequests").textContent =
            stats.totalRequests;

        document.getElementById("adminPendingRequests").textContent =
            stats.pendingRequests;

        document.getElementById("adminCompletedRequests").textContent =
            stats.completedRequests;

        document.getElementById("adminTotalVolunteers").textContent =
            stats.totalVolunteers;

        message.textContent = "Admin statistics loaded successfully!";

        await loadAdminRequests();
        await loadAdminUsers();
        await loadAdminVolunteers();
        setupAdminVolunteerSearch();
        setupAdminRequestSearch();

    } catch (error) {
        message.textContent = error.message;
    }
}
loadAdminDashboard();

async function loadAdminRequests() {
    const requestsList = document.getElementById("adminRequestsList");

    try {
        const response = await fetch("/api/admin/help-requests");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load requests.");
        }

        if (result.requests.length === 0) {
            requestsList.textContent = "No help requests found.";
            return;
        }

        requestsList.innerHTML = "";

        result.requests.forEach((request) => {
            const card = document.createElement("div");
            card.className = "admin-request-card";

            const details = [
                ["Request ID", request.id],
                ["Help Type", request.help_type],
                ["Description", request.description],
                ["Location", request.location],
                ["Status", request.status],
                ["User Name", request.user_name || "Guest"],
                ["User Email", request.user_email || "Not available"],
                ["Created At", request.created_at]
            ];

            details.forEach(([label, value]) => {
                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = label + ": ";
                paragraph.appendChild(strong);
                paragraph.appendChild(
                    document.createTextNode(String(value ?? "-"))
                );

                card.appendChild(paragraph);
            });

            requestsList.appendChild(card);
        });

    } catch (error) {
        requestsList.textContent = error.message;
    }
}

// Load Admin Users
async function loadAdminUsers() {
    const usersList = document.getElementById("adminUsersList");

    try {
        const response = await fetch("/api/admin/users");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load users.");
        }

        if (result.users.length === 0) {
            usersList.textContent = "No registered users found.";
            return;
        }

        usersList.innerHTML = "";

        result.users.forEach((user) => {
            const card = document.createElement("div");
            card.className = "admin-user-card";

            const details = [
                ["User ID", user.id],
                ["Name", user.name],
                ["Email", user.email],
                ["Role", user.role],
                ["Joined At", user.created_at]
            ];

            details.forEach(([label, value]) => {
                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = label + ": ";
                paragraph.appendChild(strong);
                paragraph.appendChild(
                    document.createTextNode(String(value ?? "-"))
                );

                card.appendChild(paragraph);
            });

            usersList.appendChild(card);
        });

    } catch (error) {
        usersList.textContent = error.message;
    }
}

// Load Admin Volunteers
async function loadAdminVolunteers() {
    const volunteersList = document.getElementById("adminVolunteersList");

    try {
        const response = await fetch("/api/admin/volunteers");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load volunteers.");
        }

        if (result.volunteers.length === 0) {
            volunteersList.textContent = "No volunteers registered.";
            return;
        }

        volunteersList.innerHTML = "";

        result.volunteers.forEach((volunteer) => {
            const card = document.createElement("div");
            card.className = "admin-volunteer-card";

            const details = [
                ["Volunteer ID", volunteer.id],
                ["Name", volunteer.name],
                ["Email", volunteer.email],
                ["Phone", volunteer.phone],
                ["Skills", volunteer.skills],
                ["Availability", volunteer.availability]
            ];

            details.forEach(([label, value]) => {
                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = label + ": ";
                paragraph.appendChild(strong);
                paragraph.appendChild(
                    document.createTextNode(String(value ?? "-"))
                );

                card.appendChild(paragraph);
            });
            // Volunteer Edit Button
const editButton = document.createElement("button");
editButton.textContent = "Edit";
editButton.className = "contact-edit-btn";

editButton.addEventListener("click", () => {
    editAdminVolunteer(volunteer);
});

// Volunteer Delete Button
const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete";
deleteButton.className = "contact-delete-btn";

deleteButton.addEventListener("click", () => {
    deleteAdminVolunteer(volunteer.id);
});

card.appendChild(editButton);
card.appendChild(deleteButton);

            volunteersList.appendChild(card);
        });

    } catch (error) {
        volunteersList.textContent = error.message;
    }
}

// Admin Volunteer Search
function setupAdminVolunteerSearch() {
    const searchInput = document.getElementById("adminVolunteerSearch");

    searchInput.addEventListener("input", () => {
        const searchTerm = searchInput.value.toLowerCase();

        const cards = document.querySelectorAll(
            "#adminVolunteersList .admin-volunteer-card"
        );

        cards.forEach((card) => {
            const volunteerDetails = card.textContent.toLowerCase();

            card.style.display = volunteerDetails.includes(searchTerm)
                ? ""
                : "none";
        });
    });
}

// Edit Admin Volunteer
async function editAdminVolunteer(volunteer) {
    const name = prompt("Enter Volunteer Name:", volunteer.name);
    if (name === null) return;

    const email = prompt("Enter Email:", volunteer.email);
    if (email === null) return;

    const phone = prompt("Enter Phone:", volunteer.phone);
    if (phone === null) return;

    const skills = prompt("Enter Skills:", volunteer.skills);
    if (skills === null) return;

    const availability = prompt(
        "Enter Availability (Available / Not Available):",
        volunteer.availability
    );
    if (availability === null) return;

    try {
        const response = await fetch(
            `/api/admin/volunteers/${volunteer.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    skills,
                    availability
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Update failed.");
        }

        alert("Volunteer updated successfully!");
        await loadAdminVolunteers();

    } catch (error) {
        alert(error.message);
    }
}


// Delete Admin Volunteer
async function deleteAdminVolunteer(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this volunteer?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `/api/admin/volunteers/${id}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Delete failed.");
        }

        alert("Volunteer deleted successfully!");
        await loadAdminVolunteers();

    } catch (error) {
        alert(error.message);
    }
}

// Admin Help Request Search
function setupAdminRequestSearch() {
    const searchInput = document.getElementById("adminRequestSearch");

    searchInput.addEventListener("input", () => {
        const searchTerm = searchInput.value.toLowerCase();

        const cards = document.querySelectorAll(
            "#adminRequestsList .admin-request-card"
        );

        cards.forEach((card) => {
            const requestDetails = card.textContent.toLowerCase();

            card.style.display = requestDetails.includes(searchTerm)
                ? ""
                : "none";
        });
    });
}

// Show Change Password Section
function showChangePassword() {
    showSection("change-password");
}
// Change Password Form
document.getElementById("changePasswordForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmNewPassword = document.getElementById("confirmNewPassword").value;
    const message = document.getElementById("passwordMessage");

    if (newPassword !== confirmNewPassword) {
        message.textContent = "New passwords do not match.";
        return;
    }

    try {
        const response = await fetch("/api/change-password", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                currentPassword: currentPassword,
                newPassword: newPassword
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Password change failed.");
        }

        message.textContent = "Password changed successfully!";
        this.reset();

    } catch (error) {
        message.textContent = error.message;
    }
});
// Show Forgot Password Section
function showForgotPassword() {
    showSection("forgot-password");
}
// Send Password Reset OTP
document.getElementById("forgotPasswordForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("forgotEmail").value.trim();
    const message = document.getElementById("forgotPasswordMessage");

    try {
        const response = await fetch("/api/forgot-password", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: email })
        });

        const result = await response.json();

        message.textContent = result.message;

    } catch (error) {
        message.textContent = "Unable to send OTP. Please try again.";
    }
});


// Reset Forgotten Password
async function resetForgotPassword() {
    const email = document.getElementById("forgotEmail").value.trim();
    const otp = document.getElementById("resetOTP").value.trim();
    const newPassword = document.getElementById("resetNewPassword").value;
    const confirmPassword = document.getElementById("resetConfirmPassword").value;
    const message = document.getElementById("forgotPasswordMessage");

    if (!email || !otp || !newPassword || !confirmPassword) {
        message.textContent = "Please fill all fields.";
        return;
    }

    if (newPassword !== confirmPassword) {
        message.textContent = "Passwords do not match.";
        return;
    }

    try {
        const response = await fetch("/api/reset-password", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                otp: otp,
                newPassword: newPassword
            })
        });

        const result = await response.json();

        message.textContent = result.message;

        if (response.ok && result.success) {
            document.getElementById("forgotPasswordForm").reset();
        }

    } catch (error) {
        message.textContent = "Password reset failed. Please try again.";
    }
}
// Emergency Contact Form
document.getElementById("emergencyContactForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const contactName = document.getElementById("contactName").value.trim();
    const phone = document.getElementById("contactPhone").value.trim();
    const relationship = document.getElementById("contactRelationship").value.trim();
    const message = document.getElementById("contactMessage");

    try {
        const response = await fetch("/api/emergency-contacts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contactName: contactName,
                phone: phone,
                relationship: relationship,
                smsConsent: document.getElementById("contactSmsConsent").checked
            })
        });

        const result = await response.json();

        message.textContent = result.message;

        if (response.ok && result.success) {
            this.reset();
            await loadEmergencyContacts();
        }

    } catch (error) {
        message.textContent = "Unable to add contact. Please try again.";
    }
});


// Load Emergency Contacts
async function loadEmergencyContacts() {
    const list = document.getElementById("emergencyContactsList");

    try {
        const response = await fetch("/api/emergency-contacts");
        const result = await response.json();

        if (!response.ok || !result.success) {
            list.textContent = result.message || "Please login to view contacts.";
            return;
        }

        list.replaceChildren();

        if (result.contacts.length === 0) {
            list.textContent = "No emergency contacts added yet.";
            return;
        }

        result.contacts.forEach(contact => {
            const card = document.createElement("div");
            card.className = "emergency-contact-card";

            const name = document.createElement("p");
            name.textContent = "Name: " + contact.contact_name;

            const phone = document.createElement("p");
            phone.textContent = "Phone: " + contact.phone;

            const relationship = document.createElement("p");
relationship.textContent = "Relationship: " + (contact.relationship || "-");

const smsStatus = document.createElement("p");

if (Number(contact.sms_consent) === 1) {
    smsStatus.textContent = "SMS Permission: Granted";
    smsStatus.style.color = "green";
} else {
    smsStatus.textContent = "SMS Permission: Not Granted";
    smsStatus.style.color = "red";
}

const deleteButton = document.createElement("button");
deleteButton.className = "contact-delete-btn";
deleteButton.textContent = "Delete";

const editButton = document.createElement("button");
editButton.className = "contact-edit-btn";
editButton.textContent = "Edit";

editButton.onclick = () => editEmergencyContact(contact);
deleteButton.onclick = () => deleteEmergencyContact(contact.id);

card.append(
    name,
    phone,
    relationship,
    smsStatus,
    editButton,
    deleteButton
);
            list.appendChild(card);
        });

    } catch (error) {
        list.textContent = "Unable to load emergency contacts.";
    }
}


// Load contacts when page opens
loadEmergencyContacts();

// Delete Emergency Contact
async function deleteEmergencyContact(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this contact?"
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(`/api/emergency-contacts/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        alert(result.message);

        if (response.ok && result.success) {
            await loadEmergencyContacts();
        }

    } catch (error) {
        alert("Unable to delete emergency contact.");
    }
}

// Edit Emergency Contact
async function editEmergencyContact(contact) {

    const newName = prompt("Enter contact name:", contact.contact_name);

    if (newName === null) return;

    const newPhone = prompt("Enter phone number:", contact.phone);

    if (newPhone === null) return;

    const newRelationship = prompt(
        "Enter relationship:",
        contact.relationship || ""
    );

    if (newRelationship === null) return;

    const currentConsent = Number(contact.sms_consent) === 1;

    const newConsent = confirm(
        currentConsent
            ? "This contact currently has SMS permission. Press OK to keep permission, or Cancel to remove it."
            : "Has this contact given permission to receive emergency SMS? Press OK only if permission was given."
    );

    try {
        const response = await fetch(
            `/api/emergency-contacts/${contact.id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contactName: newName,
                    phone: newPhone,
                    relationship: newRelationship,
                    smsConsent: newConsent
                })
            }
        );

        const result = await response.json();

        alert(result.message);

        if (response.ok && result.success) {
            await loadEmergencyContacts();
        }

    } catch (error) {
        alert("Unable to update emergency contact.");
    }
}

// Emergency SOS Alert
async function sendSOSAlert() {

    const message = document.getElementById("sosMessage");
    const locationBox = document.getElementById("sosLocation");
    const button = document.getElementById("sosButton");

    if (!navigator.geolocation) {
        message.textContent = "Location is not supported by this browser.";
        return;
    }

    button.disabled = true;
    message.textContent = "Getting your location...";

    navigator.geolocation.getCurrentPosition(async (position) => {

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        const location = `Latitude: ${latitude}, Longitude: ${longitude}`;

        locationBox.textContent = "";

        const mapLink = document.createElement("a");
        mapLink.href = `https://www.google.com/maps?q=${latitude},${longitude}`;
        mapLink.textContent = "📍 View Location on Google Maps";
        mapLink.target = "_blank";
        mapLink.rel = "noopener noreferrer";

        locationBox.appendChild(mapLink);

        try {
            const response = await fetch("/api/help-requests", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    help_type: "Emergency Assistance",
                    description: "Emergency SOS alert triggered by user.",
                    location: location
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "SOS request failed.");
            }

            message.textContent =
                "SOS request recorded successfully in LifeLink.";

            // Trigger SMS Simulation
            const smsResponse = await fetch("/api/emergency-sms-test", {
                method: "POST"
            });

            const smsResult = await smsResponse.json();

            if (smsResponse.ok && smsResult.success) {
                message.textContent +=
                    " SMS Simulation completed. Simulated messages: " +
                    (smsResult.simulatedCount || 0);
            } else {
                message.textContent +=
                    " SMS Simulation could not be completed.";
            }

        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
        }

    }, () => {
        message.textContent =
            "Unable to get location. Please allow location access.";
        button.disabled = false;
    });
}

// Test Emergency SMS
async function testEmergencySMS() {

    const button = document.getElementById("testSmsButton");
    const message = document.getElementById("smsTestMessage");

    button.disabled = true;
    message.textContent = "Testing emergency SMS...";

    try {
        const response = await fetch("/api/emergency-sms-test", {
            method: "POST"
        });

        const result = await response.json();

        message.textContent = result.message;

        if (result.success) {
            message.textContent +=
                " Simulated messages: " + result.simulatedCount;
        }

    } catch (error) {
        message.textContent = "Unable to test emergency SMS.";
    } finally {
        button.disabled = false;
    }
}