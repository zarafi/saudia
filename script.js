const STORAGE_KEYS = {
  students: "hostelStudents",
  rooms: "hostelRooms",
  theme: "hostelTheme"
};

let students = JSON.parse(localStorage.getItem(STORAGE_KEYS.students)) || [];
let rooms = JSON.parse(localStorage.getItem(STORAGE_KEYS.rooms)) || [];
let theme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
let editingStudentId = null;
let loggedInStudent = null;
let isAdmin = false;

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  if (!rooms.length) {
    rooms = createDefaultRooms();
    localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(rooms));
  }

  if (!students.length) {
    students = [
      {
        id: 1,
        studentId: "STU-001",
        name: "Amina Yusuf",
        phone: "0712345678",
        room: "101",
        roomPrice: 5000,
        amountPaid: 5000,
        paymentStatus: "Paid",
        balance: 0,
        dateJoined: "2024-01-10",
        endOfTreaty: "2025-01-10",
        paymentHistory: [{ date: new Date().toLocaleDateString(), amount: 5000, status: "Paid" }]
      },
      {
        id: 2,
        studentId: "STU-002",
        name: "John Kimani",
        phone: "0723456789",
        room: "102",
        roomPrice: 5000,
        amountPaid: 2500,
        paymentStatus: "Unpaid",
        balance: 2500,
        dateJoined: "2024-02-18",
        endOfTreaty: "2025-02-18",
        paymentHistory: [{ date: new Date().toLocaleDateString(), amount: 2500, status: "Unpaid" }]
      }
    ];
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
  }

  syncRooms();
  applyTheme(theme);
  renderAll();
  updateDate();
  populateReportStudents();
  renderMonthlyReportStats();
  showSection("dashboardSection");
}

function readStudentPhoto(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const maxWidth = 800;
        const maxHeight = 800;
        let width = image.width;
        let height = image.height;

        const scale = Math.min(1, maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, width, height);

        const mimeType = file.type && file.type.includes("png") ? "image/png" : "image/jpeg";
        const dataUrl = canvas.toDataURL(mimeType, 0.8);
        resolve(dataUrl);
      };
      image.onerror = () => resolve("");
      image.src = reader.result;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

async function previewStudentPhoto(event, existingPhoto = "") {
  const preview = document.getElementById("studentPhotoPreview");
  const uploadContent = document.getElementById("photoUploadContent");
  if (!preview) return;

  const selectedFile = event?.target?.files?.[0];
  if (selectedFile) {
    const photoDataUrl = await readStudentPhoto(selectedFile);
    if (photoDataUrl) {
      preview.src = photoDataUrl;
      preview.classList.remove("hidden");
      if (uploadContent) {
        uploadContent.classList.add("hidden");
      }
    } else {
      preview.src = "";
      preview.classList.add("hidden");
      if (uploadContent) {
        uploadContent.classList.remove("hidden");
      }
    }
    return;
  }

  if (existingPhoto) {
    preview.src = existingPhoto;
    preview.classList.remove("hidden");
    if (uploadContent) {
      uploadContent.classList.add("hidden");
    }
  } else {
    preview.src = "";
    preview.classList.add("hidden");
    if (uploadContent) {
      uploadContent.classList.remove("hidden");
    }
  }
}

function openPhotoPicker() {
  const input = document.getElementById("studentPhoto");
  if (input) {
    input.click();
  }
}

function handlePhotoDragOver(event) {
  event.preventDefault();
  event.stopPropagation();
  const area = document.getElementById("photoUploadArea");
  if (area) {
    area.classList.add("dragging");
  }
}

function handlePhotoDragLeave(event) {
  event.preventDefault();
  event.stopPropagation();
  const area = document.getElementById("photoUploadArea");
  if (area) {
    area.classList.remove("dragging");
  }
}

function handlePhotoDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  const area = document.getElementById("photoUploadArea");
  if (area) {
    area.classList.remove("dragging");
  }

  const file = event.dataTransfer?.files?.[0];
  if (!file || !file.type.startsWith("image/")) {
    return;
  }

  const input = document.getElementById("studentPhoto");
  if (!input) {
    return;
  }

  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  input.files = dataTransfer.files;
  previewStudentPhoto({ target: { files: dataTransfer.files } });
}

function login(event) {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username === "admin" && password === "1234") {
    loggedInStudent = null;
    isAdmin = true;
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    document.getElementById("dashboardSection").classList.remove("hidden");
    document.getElementById("studentDashboardSection").classList.add("hidden");
    updateWelcomeMessage();
    updateSidebarForRole();
    showSection("dashboardSection");
  } else {
    alert("Invalid Username or Password");
  }
}

function studentLogin(event) {
  event.preventDefault();
  const studentId = document.getElementById("studentLoginId").value.trim();
  const phone = document.getElementById("studentLoginPhone").value.trim();

  loggedInStudent = students.find((student) => student.studentId === studentId && student.phone === phone);

  if (loggedInStudent) {
    isAdmin = false;
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    updateWelcomeMessage();
    updateSidebarForRole();
    showStudentDashboard();
  } else {
    alert("Student not found. Please check your Student ID and phone number.");
  }
}

function logout() {
  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
  document.getElementById("loginForm").reset();
  document.getElementById("studentLoginForm").reset();
  loggedInStudent = null;
  isAdmin = false;
  document.getElementById("dashboardSection").classList.remove("hidden");
  document.getElementById("studentDashboardSection").classList.add("hidden");
  updateWelcomeMessage();
  updateSidebarForRole();
  showSection("dashboardSection");
}

function showSection(sectionId) {
  if (!isAdmin && ["studentSection", "roomSection", "paymentSection"].includes(sectionId)) {
    showStudentDashboard();
    return;
  }

  document.querySelectorAll(".main-section").forEach((section) => section.classList.add("hidden"));
  document.getElementById(sectionId).classList.remove("hidden");

  document.querySelectorAll(".sidebar li[data-section]").forEach((item) => {
    item.classList.toggle("active", item.getAttribute("data-section") === sectionId);
  });
}

function updateSidebarForRole() {
  const adminItems = document.querySelectorAll('.sidebar li[data-section="studentSection"], .sidebar li[data-section="roomSection"], .sidebar li[data-section="paymentSection"]');
  const profileItem = document.querySelector('.sidebar li[data-section="studentDashboardSection"]');

  if (isAdmin) {
    adminItems.forEach((item) => {
      item.style.display = "block";
    });
    if (profileItem) {
      profileItem.style.display = "none";
    }
  } else {
    adminItems.forEach((item) => {
      item.style.display = "none";
    });
    if (profileItem) {
      profileItem.style.display = "block";
    }
  }
}

function showStudentDashboard() {
  if (!loggedInStudent) return;

  const profileCard = document.getElementById("studentProfileCard");
  profileCard.innerHTML = `
    <div class="profile-top">
      ${loggedInStudent.photo ? `<img class="profile-avatar" src="${loggedInStudent.photo}" alt="${loggedInStudent.name}" />` : `<div class="photo-placeholder" style="width:84px;height:84px;"></div>`}
      <div>
        <h3>${loggedInStudent.name}</h3>
        <p><strong>Student ID:</strong> ${loggedInStudent.studentId}</p>
      </div>
    </div>
    <p><strong>Phone:</strong> ${loggedInStudent.phone}</p>
    <p><strong>Room:</strong> ${loggedInStudent.room}</p>
    <p><strong>Date Joined:</strong> ${formatReportDate(loggedInStudent.dateJoined)}</p>
    <p><strong>End of Treaty:</strong> ${formatReportDate(loggedInStudent.endOfTreaty)}</p>
    <p><strong>Payment Status:</strong> ${loggedInStudent.paymentStatus}</p>
    <p><strong>Amount Paid:</strong> ${loggedInStudent.amountPaid}</p>
    <p><strong>Balance:</strong> ${loggedInStudent.balance}</p>
  `;

  document.getElementById("studentDashboardSection").classList.remove("hidden");
  document.getElementById("dashboardSection").classList.add("hidden");
  document.querySelectorAll(".sidebar li[data-section]").forEach((item) => item.classList.remove("active"));
  const profileItem = document.querySelector('.sidebar li[data-section="studentDashboardSection"]');
  if (profileItem) {
    profileItem.classList.add("active");
  }
}

function toggleTheme() {
  theme = theme === "light" ? "dark" : "light";
  applyTheme(theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}

function applyTheme(mode) {
  document.body.classList.toggle("dark", mode === "dark");
  const button = document.getElementById("themeToggle");
  if (button) {
    button.textContent = mode === "dark" ? "☀️ Light" : "🌙 Dark";
  }
}

function createDefaultRooms() {
  return [
    { number: 101, price: 5000, status: "Available" },
    { number: 102, price: 5000, status: "Available" },
    { number: 103, price: 5000, status: "Available" },
    { number: 104, price: 5000, status: "Available" }
  ];
}

function syncRooms() {
  const occupiedRooms = new Set(students.filter((student) => student.room).map((student) => student.room));
  rooms = rooms.map((room) => ({
    ...room,
    status: occupiedRooms.has(String(room.number)) ? "Occupied" : "Available"
  }));
  localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(rooms));
}

function updateStudentFormMode(isEditing) {
  const title = document.getElementById("studentFormTitle");
  const hint = document.getElementById("studentFormHint");
  const button = document.getElementById("studentSubmitBtn");

  if (!title || !hint || !button) return;

  if (isEditing) {
    title.textContent = "Edit Student";
    hint.textContent = "Update the selected student details below.";
    button.textContent = "Save Changes";
  } else {
    title.textContent = "Add New Student";
    hint.textContent = "Use this form to add a new student or edit one from the table below.";
    button.textContent = "Add Student";
  }
}

async function saveStudent() {
  const studentId = document.getElementById("studentIdNumber").value.trim();
  const name = document.getElementById("studentName").value.trim();
  const phone = document.getElementById("studentPhone").value.trim();
  const room = document.getElementById("studentRoom").value.trim();
  const dateJoined = document.getElementById("studentDateJoined").value || new Date().toISOString().slice(0, 10);
  const endOfTreaty = document.getElementById("studentTreatyEnd").value || "";
  const roomPrice = Number(document.getElementById("roomPrice").value) || 5000;
  const amountPaid = Number(document.getElementById("amountPaid").value) || 0;
  const paymentStatus = document.getElementById("paymentStatus").value;
  const photoInput = document.getElementById("studentPhoto");

  if (!studentId || !name || !phone || !room) {
    alert("Please fill in the student ID, name, phone number, and room number.");
    return;
  }

  const balance = Math.max(roomPrice - amountPaid, 0);
  const historyEntry = {
    date: new Date().toLocaleDateString(),
    amount: amountPaid,
    status: paymentStatus
  };
  const photo = photoInput?.files?.[0]
    ? await readStudentPhoto(photoInput.files[0])
    : editingStudentId
      ? students.find((student) => student.id === editingStudentId)?.photo || ""
      : "";

  if (editingStudentId) {
    students = students.map((student) => {
      if (student.id === editingStudentId) {
        const updatedHistory = [...student.paymentHistory, historyEntry];
        return {
          ...student,
          studentId,
          name,
          phone,
          room,
          dateJoined,
          endOfTreaty,
          roomPrice,
          amountPaid,
          paymentStatus,
          balance,
          photo,
          paymentHistory: updatedHistory
        };
      }
      return student;
    });
  } else {
    students.push({
      id: Date.now(),
      studentId,
      name,
      phone,
      room,
      dateJoined,
      endOfTreaty,
      roomPrice,
      amountPaid,
      paymentStatus,
      balance,
      photo,
      paymentHistory: [historyEntry]
    });
  }

  const roomNumber = Number(room);
  const existingRoom = rooms.find((item) => item.number === roomNumber);
  if (!existingRoom) {
    rooms.push({ number: roomNumber, price: roomPrice, status: "Occupied" });
  } else {
    existingRoom.price = roomPrice;
  }

  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
  localStorage.setItem(STORAGE_KEYS.rooms, JSON.stringify(rooms));
  resetStudentForm();
  renderAll();
}

function editStudent(id) {
  const student = students.find((item) => item.id === id);
  if (!student) return;

  editingStudentId = id;
  document.getElementById("studentId").value = student.id;
  document.getElementById("studentIdNumber").value = student.studentId;
  document.getElementById("studentName").value = student.name;
  document.getElementById("studentPhone").value = student.phone;
  document.getElementById("studentRoom").value = student.room;
  document.getElementById("studentDateJoined").value = student.dateJoined || "";
  document.getElementById("studentTreatyEnd").value = student.endOfTreaty || "";
  document.getElementById("roomPrice").value = student.roomPrice || 5000;
  document.getElementById("amountPaid").value = student.amountPaid || 0;
  document.getElementById("paymentStatus").value = student.paymentStatus || "Unpaid";
  previewStudentPhoto(null, student.photo || "");
  updateStudentFormMode(true);
  showSection("studentSection");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteStudent(id) {
  students = students.filter((student) => student.id !== id);
  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
  syncRooms();
  renderAll();
}

function searchStudent() {
  renderStudents();
}

function resetStudentForm() {
  editingStudentId = null;
  document.getElementById("studentId").value = "";
  document.getElementById("studentIdNumber").value = "";
  document.getElementById("studentName").value = "";
  document.getElementById("studentPhone").value = "";
  document.getElementById("studentRoom").value = "";
  document.getElementById("studentDateJoined").value = "";
  document.getElementById("studentTreatyEnd").value = "";
  document.getElementById("roomPrice").value = "";
  document.getElementById("amountPaid").value = "";
  document.getElementById("paymentStatus").value = "Unpaid";
  const photoInput = document.getElementById("studentPhoto");
  if (photoInput) {
    photoInput.value = "";
  }
  const area = document.getElementById("photoUploadArea");
  if (area) {
    area.classList.remove("dragging");
  }
  previewStudentPhoto();
  updateStudentFormMode(false);
}

function renderAll() {
  renderStudents();
  updateDashboard();
  renderRooms();
  renderPayments();
  populateReportStudents();
  renderMonthlyReportStats();
}

function renderStudents() {
  const studentList = document.getElementById("studentList");
  const query = document.getElementById("searchInput").value.toLowerCase();

  const filteredStudents = students.filter((student) => {
    return student.name.toLowerCase().includes(query) || student.room.toLowerCase().includes(query);
  });

  if (!filteredStudents.length) {
    studentList.innerHTML = `<tr><td colspan="11" class="empty-state">No students found</td></tr>`;
    return;
  }

  studentList.innerHTML = filteredStudents.map((student) => `
    <tr>
      <td>${student.studentId}</td>
      <td>${student.photo ? `<img class="student-photo" src="${student.photo}" alt="${student.name}" />` : `<div class="photo-placeholder"></div>`}</td>
      <td>${student.name}</td>
      <td>${student.phone}</td>
      <td>${student.room}</td>
      <td>${formatReportDate(student.dateJoined)}</td>
      <td>${formatReportDate(student.endOfTreaty)}</td>
      <td>${student.paymentStatus}</td>
      <td>${student.amountPaid}</td>
      <td>${student.balance}</td>
      <td>
        <button class="btn btn-secondary" type="button" onclick="editStudent(${student.id})">Edit Student</button>
        <button class="btn btn-danger" type="button" onclick="deleteStudent(${student.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function renderRooms() {
  const roomGrid = document.getElementById("roomGrid");
  roomGrid.innerHTML = rooms.map((room) => `
    <div class="room-card ${room.status.toLowerCase()}">
      <h3>Room ${room.number}</h3>
      <p>Status: ${room.status}</p>
      <p>Price: ${room.price}</p>
    </div>
  `).join("");
}

function renderPayments() {
  const paymentTable = document.getElementById("paymentTable");
  if (!students.length) {
    paymentTable.innerHTML = `<tr><td colspan="6" class="empty-state">No payment records yet</td></tr>`;
    return;
  }

  paymentTable.innerHTML = students.map((student) => `
    <tr>
      <td>${student.studentId}</td>
      <td>${student.name}</td>
      <td>${student.phone}</td>
      <td>${student.room}</td>
      <td>${student.paymentStatus}</td>
      <td>${student.amountPaid}</td>
      <td>${student.balance}</td>
      <td>
        <ul class="history-list">
          ${student.paymentHistory.map((entry) => `<li>${entry.date}: ${entry.amount} (${entry.status})</li>`).join("")}
        </ul>
      </td>
    </tr>
  `).join("");
}

function updateDashboard() {
  const availableRooms = rooms.filter((room) => room.status === "Available").length;
  const occupiedRooms = rooms.filter((room) => room.status === "Occupied").length;
  const totalRevenue = students.reduce((sum, student) => sum + (Number(student.amountPaid) || 0), 0);
  const totalStudents = students.length;
  const occupiedPercent = totalStudents ? Math.round((occupiedRooms / Math.max(rooms.length, 1)) * 100) : 0;

  document.getElementById("totalStudents").textContent = totalStudents;
  document.getElementById("availableRooms").textContent = availableRooms;
  document.getElementById("occupiedRooms").textContent = occupiedRooms;
  document.getElementById("totalRevenue").textContent = totalRevenue.toLocaleString();

  const chart = document.getElementById("occupancyChart");
  const centerText = document.getElementById("occupancyCenterText");
  const legendOccupied = document.getElementById("legendOccupied");
  const legendAvailable = document.getElementById("legendAvailable");
  const listPreview = document.getElementById("studentListPreview");

  if (chart) {
    const occupiedAngle = rooms.length ? (occupiedRooms / rooms.length) * 360 : 0;
    chart.style.background = `conic-gradient(var(--primary) 0deg ${occupiedAngle}deg, #16a34a ${occupiedAngle}deg 360deg)`;
  }

  if (centerText) {
    centerText.textContent = `${occupiedPercent}%`;
  }

  if (legendOccupied) {
    legendOccupied.textContent = occupiedRooms;
  }

  if (legendAvailable) {
    legendAvailable.textContent = availableRooms;
  }

  if (listPreview) {
    listPreview.innerHTML = students.slice(0, 5).map((student) => `
      <li>
        <div class="student-meta">
          <strong>${student.name}</strong>
          <span class="student-room">Room ${student.room}</span>
        </div>
        <span class="panel-badge">${student.paymentStatus}</span>
      </li>
    `).join("");
  }
}

function populateReportStudents(query = "") {
  const select = document.getElementById("reportStudentSelect");
  if (!select) return;

  const searchTerm = query.toLowerCase();
  const filteredStudents = students.filter((student) => {
    const haystack = `${student.studentId} ${student.name} ${student.room}`.toLowerCase();
    return haystack.includes(searchTerm);
  });

  select.innerHTML = '<option value="">Choose a student</option>' + filteredStudents.map((student) => `
    <option value="${student.id}">${student.studentId} - ${student.name}</option>
  `).join("");
}

function filterReportStudents() {
  const searchInput = document.getElementById("reportSearchInput");
  if (!searchInput) return;
  populateReportStudents(searchInput.value);
}

function formatReportDate(value) {
  if (!value) return "Not recorded";
  const parsedDate = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? value : parsedDate.toLocaleDateString();
}

function renderMonthlyReportStats() {
  const container = document.getElementById("monthlyReportStats");
  if (!container) return;

  const today = new Date();
  const joinedThisMonth = students.filter((student) => {
    if (!student.dateJoined) return false;
    const joined = new Date(`${student.dateJoined}T00:00:00`);
    return joined.getMonth() === today.getMonth() && joined.getFullYear() === today.getFullYear();
  });

  const paidStudents = students.filter((student) => student.paymentStatus === "Paid");
  const unpaidStudents = students.filter((student) => student.paymentStatus !== "Paid");
  const totalBalance = students.reduce((sum, student) => sum + (Number(student.balance) || 0), 0);

  container.innerHTML = `
    <div class="stat-card">
      <h4>Students This Month</h4>
      <p>${joinedThisMonth.length}</p>
    </div>
    <div class="stat-card">
      <h4>Paid Students</h4>
      <p>${paidStudents.length}</p>
    </div>
    <div class="stat-card">
      <h4>Unpaid Students</h4>
      <p>${unpaidStudents.length}</p>
    </div>
    <div class="stat-card">
      <h4>Total Balance</h4>
      <p>${totalBalance}</p>
    </div>
  `;
}

function buildStudentReceiptMarkup(student) {
  return `
    <div class="report-pass">
      <div class="report-header">
        <div>
          <h3 class="report-title">Hostel Receipt</h3>
          <p class="form-hint">Student payment and profile summary</p>
        </div>
        ${student.photo ? `<img class="report-photo" src="${student.photo}" alt="${student.name}" />` : `<div class="photo-placeholder" style="width:84px;height:84px;"></div>`}
      </div>
      <div class="report-meta">
        <p><strong>Student Information Card</strong></p>
        <p><strong>Name:</strong> ${student.name}</p>
        <p><strong>Student ID:</strong> ${student.studentId}</p>
        <p><strong>Phone:</strong> ${student.phone}</p>
        <p><strong>Payment Status:</strong> ${student.paymentStatus}</p>
        <p><strong>Room Number:</strong> ${student.room}</p>
        <p><strong>Date Joined:</strong> ${formatReportDate(student.dateJoined)}</p>
        <p><strong>End of Treaty:</strong> ${formatReportDate(student.endOfTreaty)}</p>
        <p><strong>Amount Paid:</strong> ${student.amountPaid}</p>
        <p><strong>Balance:</strong> ${student.balance}</p>
      </div>
    </div>
  `;
}

function generateStudentReport() {
  const select = document.getElementById("reportStudentSelect");
  const reportCard = document.getElementById("studentReportCard");
  if (!select || !reportCard) return;

  const student = students.find((item) => String(item.id) === select.value);
  if (!student) {
    reportCard.innerHTML = '<div class="empty-state">Select a student to view the report.</div>';
    return;
  }

  reportCard.innerHTML = buildStudentReceiptMarkup(student);
}

function printStudentPass() {
  const select = document.getElementById("reportStudentSelect");
  if (!select) return;

  const student = students.find((item) => String(item.id) === select.value);
  if (!student) {
    alert("Please select a student first.");
    return;
  }

  const printWindow = window.open('', '', 'width=800,height=700');
  printWindow.document.write(`
    <html>
      <head>
        <title>Student Receipt</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; }
          .pass { border: 2px solid #2563eb; border-radius: 12px; padding: 20px; }
          h2 { color: #2563eb; }
        </style>
      </head>
      <body>
        <div class="pass">
          ${buildStudentReceiptMarkup(student)}
        </div>
        <script>window.print();</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}

function downloadStudentPass() {
  const select = document.getElementById("reportStudentSelect");
  if (!select) return;

  const student = students.find((item) => String(item.id) === select.value);
  if (!student) {
    alert("Please select a student first.");
    return;
  }

  const lines = [
    "Hostel Receipt",
    "",
    `Student: ${student.name}`,
    `Student ID: ${student.studentId}`,
    `Phone: ${student.phone}`,
    `Payment Status: ${student.paymentStatus}`,
    `Room Number: ${student.room}`,
    `Date Joined: ${formatReportDate(student.dateJoined)}`,
    `End of Treaty: ${formatReportDate(student.endOfTreaty)}`,
    `Amount Paid: ${student.amountPaid}`,
    `Balance: ${student.balance}`
  ];

  const content = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 200 >>
stream
BT
/F1 16 Tf
72 750 Td
(${lines[0]}) Tj
0 -24 Td
(${lines[2].replace(/:/g, ":")}) Tj
0 -18 Td
(${lines[3]}) Tj
0 -18 Td
(${lines[4]}) Tj
0 -18 Td
(${lines[5]}) Tj
0 -18 Td
(${lines[6]}) Tj
0 -18 Td
(${lines[7]}) Tj
0 -18 Td
(${lines[8]}) Tj
0 -18 Td
(${lines[9]}) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000010 00000 n 
0000000062 00000 n 
0000000119 00000 n 
0000000206 00000 n 
0000000305 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
0
%%EOF`;

  const blob = new Blob([content], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${student.name.replace(/\s+/g, "_")}_receipt.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function updateWelcomeMessage() {
  const title = document.getElementById("welcomeTitle");
  const subtitle = document.getElementById("welcomeSubtitle");

  if (!title || !subtitle) return;

  if (loggedInStudent) {
    title.textContent = `Welcome, ${loggedInStudent.name}`;
    subtitle.textContent = "View your hostel profile and payment details";
  } else {
    title.textContent = "Welcome, Admin";
    subtitle.textContent = "Manage hostel students, rooms, and payments";
  }
}

function updateDate() {
  const dateElement = document.getElementById("currentDate");
  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }
}
