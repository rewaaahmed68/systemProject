// =======================================================
// 1. الإعدادات الأساسية والمتغيرات العامة
// =======================================================
const DB_KEY = 'scrs_db_v1';
const SESSION_KEY = 'scrs_session';
const SESSION_TIMEOUT = 15 * 60 * 1000; // 15 دقيقة
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'];

const pageLoadStartTime = performance.now();
let db = null;

// =======================================================
// 2. دوال مساعدة (Helpers)
// =======================================================
function timeToMinutes(timeStr) {
  const parts = timeStr.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function isTimeOverlap(sec1, sec2) {
  if (sec1.day !== sec2.day) return false;
  const start1 = timeToMinutes(sec1.start);
  const end1 = timeToMinutes(sec1.end);
  const start2 = timeToMinutes(sec2.start);
  const end2 = timeToMinutes(sec2.end);
  return start1 < end2 && start2 < end1;
}

function getCourseByCode(code) { return db.courses.find(c => c.code === code); }
function getSectionById(id) { return db.sections.find(s => s.id === id); }
function getCurrentStudent() { 
  const session = getSession();
  return session ? db.students.find(s => s.id === session.id) : null; 
}

function getEnrolledCount(sectionId) {
  return db.registrations.filter(r => r.sectionId === sectionId).length;
}

function getStudentRegs(studentId) {
  return db.registrations.filter(r => r.studentId === studentId);
}

function getStudentCredits(studentId) {
  let total = 0;
  const regs = getStudentRegs(studentId);
  for (let i = 0; i < regs.length; i++) {
    const course = getCourseByCode(regs[i].courseCode);
    if (course) total += course.credits;
  }
  return total;
}

// =======================================================
// 3. الداتا بيز (التخزين المحلي)
// =======================================================
function getDefaultData() {
  return {
    admins: [{ username: 'admin', password: 'admin123' }],
    students: [
      { id: '2021001', name: 'Sara Ahmed', password: '1234', paid: true, maxCredits: 18, completed: ['CS101'] },
      { id: '2021002', name: 'Omar Khaled', password: '1234', paid: false, maxCredits: 12, completed: [] },
      { id: '2021003', name: 'Mona Adel', password: '1234', paid: true, maxCredits: 18, completed: [] }
    ],
    courses: [
      { code: 'CS101', name: 'Introduction to Programming', credits: 3, prereq: null },
      { code: 'CS201', name: 'Data Structures', credits: 4, prereq: 'CS101' },
      { code: 'MA101', name: 'Calculus I', credits: 3, prereq: null },
      { code: 'EN101', name: 'English Composition', credits: 2, prereq: null },
      { code: 'CS301', name: 'Database Systems', credits: 3, prereq: 'CS201' }
    ],
    sections: [
      { id: 'SEC-1', courseCode: 'CS101', day: 'Monday', start: '09:00', end: '10:30', room: 'A101', capacity: 30 },
      { id: 'SEC-2', courseCode: 'CS101', day: 'Tuesday', start: '11:00', end: '12:30', room: 'A102', capacity: 1 },
      { id: 'SEC-3', courseCode: 'CS201', day: 'Tuesday', start: '11:00', end: '12:30', room: 'B203', capacity: 25 },
      { id: 'SEC-4', courseCode: 'MA101', day: 'Sunday', start: '08:00', end: '09:30', room: 'C105', capacity: 40 },
      { id: 'SEC-5', courseCode: 'EN101', day: 'Monday', start: '11:00', end: '12:00', room: 'D110', capacity: 35 },
      { id: 'SEC-6', courseCode: 'CS301', day: 'Wednesday', start: '10:00', end: '11:30', room: 'B210', capacity: 20 }
    ],
    registrations: [
      { studentId: '2021003', courseCode: 'MA101', sectionId: 'SEC-4' },
      { studentId: '2021003', courseCode: 'CS101', sectionId: 'SEC-2' }
    ]
  };
}

function loadDB() {
  const savedData = localStorage.getItem(DB_KEY);
  if (savedData) {
    db = JSON.parse(savedData);
  } else {
    db = getDefaultData();
    saveDB();
  }
}

function saveDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

// =======================================================
// 4. إدارة الجلسة (Session)
// =======================================================
function getSession() {
  const s = sessionStorage.getItem(SESSION_KEY);
  if (!s) return null;
  const sessionData = JSON.parse(s);
  if (Date.now() - sessionData.lastActivity > SESSION_TIMEOUT) {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
  return sessionData;
}

function saveSession(role, id) {
  const session = { role: role, id: id, lastActivity: Date.now() };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function updateSessionActivity() {
  const session = getSession();
  if (session) {
    session.lastActivity = Date.now();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

['click', 'keydown', 'mousemove', 'scroll'].forEach(function(event) {
  document.addEventListener(event, updateSessionActivity);
});

function checkAccess(requiredRole) {
  const session = getSession();
  if (!session) {
    window.location.href = 'index.html';
    return null;
  }
  if (session.role !== requiredRole) {
    window.location.href = session.role === 'student' ? 'student-courses.html' : 'admin-courses.html';
    return null;
  }
  return session;
}

// =======================================================
// 5. التذييل (Footer) والأداء
// =======================================================
function setupFooter() {
  const footer = document.createElement('footer');
  footer.className = 'app-footer';
  footer.innerHTML = `
    <span id="perfIndicator">Loading...</span>
    <span> • v1.0.0 • Student Course Registration</span>
  `;
  document.body.appendChild(footer);
}

function reportPerformance() {
  const timeTaken = Math.round(performance.now() - pageLoadStartTime);
  const passed = timeTaken < 3000;
  const indicator = document.getElementById('perfIndicator');
  
  if (indicator) {
    indicator.textContent = `Loaded in ${timeTaken}ms ${passed ? '✓' : '⚠'}`;
    indicator.style.color = passed ? '#15803d' : '#b91c1c';
  }
}

// =======================================================
// 6. شريط التنقل العلوي (Topbar)
// =======================================================
function setupTopBar(role) {
  const whoami = document.getElementById('whoami');
  if (whoami) {
    if (role === 'student') {
      const student = getCurrentStudent();
      whoami.textContent = student.name + ' — ' + student.id;
    } else {
      whoami.textContent = 'Administrator';
    }
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = function() {
      if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = 'index.html';
      }
    };
  }
}

// =======================================================
// 7. تسجيل الدخول والتسجيل
// =======================================================
function initLogin() {
  let currentRole = 'student';

  const tabs = document.querySelectorAll('.role-tab');
  tabs.forEach(function(tab) {
    tab.onclick = function() {
      currentRole = this.getAttribute('data-role');
      tabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      
      const hint = document.getElementById('loginHint');
      hint.textContent = currentRole === 'student' ? 'Demo: 2021001 / 1234' : 'Demo: admin / admin123';
    };
  });

  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  loginForm.onsubmit = function(e) {
    e.preventDefault();
    const id = document.getElementById('loginId').value.trim();
    const pass = document.getElementById('loginPass').value;

    if (currentRole === 'student') {
      const student = db.students.find(s => s.id === id && s.password === pass);
      if (student) {
        saveSession('student', student.id);
        window.location.href = 'student-courses.html';
      } else {
        alert('❌ Invalid student ID or password.');
      }
    } else {
      const admin = db.admins.find(a => a.username === id && a.password === pass);
      if (admin) {
        saveSession('admin', admin.username);
        window.location.href = 'admin-courses.html';
      } else {
        alert('❌ Invalid admin credentials.');
      }
    }
  };
}

function initRegister() {
  const regForm = document.getElementById('registerForm');
  if (!regForm) return;

  regForm.onsubmit = function(e) {
    e.preventDefault();
    const id = document.getElementById('regId').value.trim();
    const name = document.getElementById('regName').value.trim();
    const pass = document.getElementById('regPass').value;
    const pass2 = document.getElementById('regPass2').value;

    if (!/^\d{5,10}$/.test(id)) return alert('❌ ID must be 5-10 digits');
    if (db.students.some(s => s.id === id)) return alert('❌ ID already exists');
    if (pass !== pass2) return alert('❌ Passwords do not match');

    db.students.push({ id, name, password: pass, paid: false, maxCredits: 18, completed: [] });
    saveDB();
    
    alert('✅ Account created! Redirecting...');
    setTimeout(function() { window.location.href = 'index.html'; }, 1500);
  };
}

// =======================================================
// 8. دوال التحقق من التسجيل
// =======================================================
function validateRegistration(student, course, section) {
  if (!student.paid) return { ok: false, msg: '❌ Registration blocked: unpaid tuition fees.' };
  
  const alreadyReg = db.registrations.some(r => r.studentId === student.id && r.courseCode === course.code);
  if (alreadyReg) return { ok: false, msg: '❌ You are already registered in this course.' };

  if (getEnrolledCount(section.id) >= section.capacity) return { ok: false, msg: '❌ This section is full.' };

  if (course.prereq && !student.completed.includes(course.prereq)) {
    return { ok: false, msg: '❌ Prerequisite not met: ' + course.prereq };
  }

  if (getStudentCredits(student.id) + course.credits > student.maxCredits) {
    return { ok: false, msg: '❌ Credit limit exceeded.' };
  }

  const myRegs = getStudentRegs(student.id);
  for (let i = 0; i < myRegs.length; i++) {
    const mySection = getSectionById(myRegs[i].sectionId);
    if (mySection && isTimeOverlap(mySection, section)) {
      return { ok: false, msg: '❌ Schedule conflict with ' + mySection.courseCode };
    }
  }

  return { ok: true, msg: '' };
}

// =======================================================
// 9. صفحات الطالب
// =======================================================
function initStudentCourses() {
  setupTopBar('student');
  const courseListDiv = document.getElementById('courseList');
  const searchInput = document.getElementById('searchInput');

  function renderCourses(keyword) {
    const search = (keyword || '').toLowerCase();
    const filteredCourses = db.courses.filter(function(c) {
      return c.code.toLowerCase().includes(search) || c.name.toLowerCase().includes(search);
    });

    if (filteredCourses.length === 0) {
      courseListDiv.innerHTML = '<div class="empty">No courses found.</div>';
      return;
    }

    let html = '';
    filteredCourses.forEach(function(course) {
      const courseSections = db.sections.filter(s => s.courseCode === course.code);
      let sectionsHtml = '';
      
      courseSections.forEach(function(sec) {
        const taken = getEnrolledCount(sec.id);
        const isFull = taken >= sec.capacity;
        const badge = isFull ? '<span class="badge danger">Full</span>' : '<span class="badge ok">Available</span>';
        
        sectionsHtml += `
          <tr>
            <td><b>${sec.id}</b></td>
            <td>${sec.day}</td>
            <td>${sec.start} - ${sec.end}</td>
            <td>${sec.room}</td>
            <td>${taken}/${sec.capacity} ${badge}</td>
            <td><button class="btn small primary register-btn" data-id="${sec.id}">Register</button></td>
          </tr>
        `;
      });

      html += `
        <div class="card">
          <div class="card-head">
            <h3>${course.code} — ${course.name}</h3>
            <p class="muted small">${course.credits} Credits | Prerequisite: ${course.prereq || 'None'}</p>
          </div>
          <table class="table">
            <thead><tr><th>Section</th><th>Day</th><th>Time</th><th>Room</th><th>Seats</th><th>Action</th></tr></thead>
            <tbody>${sectionsHtml || '<tr><td colspan="6">No sections</td></tr>'}</tbody>
          </table>
        </div>
      `;
    });

    courseListDiv.innerHTML = html;

    courseListDiv.querySelectorAll('.register-btn').forEach(function(btn) {
      btn.onclick = function() {
        const sectionId = this.getAttribute('data-id');
        registerCourse(sectionId, renderCourses, searchInput.value);
      };
    });
  }

  if (searchInput) searchInput.oninput = function() { renderCourses(this.value); };
  renderCourses('');
}

function registerCourse(sectionId, callback, currentSearch) {
  const section = getSectionById(sectionId);
  const course = getCourseByCode(section.courseCode);
  const student = getCurrentStudent();

  const result = validateRegistration(student, course, section);
  if (!result.ok) return alert(result.msg);

  const confirmMsg = `Confirm Registration?\n\nCourse: ${course.name}\nSection: ${section.id}\nDay: ${section.day}\nTime: ${section.start} - ${section.end}`;
  
  if (confirm(confirmMsg)) {
    db.registrations.push({ studentId: student.id, courseCode: course.code, sectionId: section.id });
    saveDB();
    alert(`✅ Registered successfully in ${course.code}!`);
    if (callback) callback(currentSearch);
  }
}

function initStudentMyCourses() {
  setupTopBar('student');
  const student = getCurrentStudent();
  const tbody = document.getElementById('myCoursesBody');
  const creditsSpan = document.getElementById('myCredits');

  function renderMyCourses() {
    const myRegs = getStudentRegs(student.id);
    let html = '';

    myRegs.forEach(function(r) {
      const course = getCourseByCode(r.courseCode);
      const section = getSectionById(r.sectionId);
      html += `
        <tr>
          <td><b>${course.code}</b></td>
          <td>${course.name}</td>
          <td>${course.credits}</td>
          <td>${section.day} ${section.start}-${section.end}</td>
          <td>${section.room}</td>
          <td><button class="btn small danger drop-btn" data-code="${course.code}">Drop</button></td>
        </tr>
      `;
    });

    tbody.innerHTML = html || '<tr><td colspan="6" class="muted">No courses registered.</td></tr>';
    if (creditsSpan) creditsSpan.textContent = getStudentCredits(student.id) + ' / ' + student.maxCredits;

    tbody.querySelectorAll('.drop-btn').forEach(function(btn) {
      btn.onclick = function() {
        const code = this.getAttribute('data-code');
        if (confirm('Drop this course?')) {
          db.registrations = db.registrations.filter(r => !(r.studentId === student.id && r.courseCode === code));
          saveDB();
          alert('Course dropped');
          renderMyCourses();
        }
      };
    });
  }

  renderMyCourses();
}

function initStudentSchedule() {
  setupTopBar('student');
  const grid = document.getElementById('scheduleGrid');
  const myRegs = getStudentRegs(getCurrentStudent().id);

  if (myRegs.length === 0) {
    grid.innerHTML = '<div class="empty">No classes scheduled.</div>';
    return;
  }

  let html = '';
  DAYS.forEach(function(day) {
    let dayClasses = myRegs.filter(function(r) {
      const sec = getSectionById(r.sectionId);
      return sec && sec.day === day;
    });

    let slotsHtml = '';
    dayClasses.forEach(function(r) {
      const sec = getSectionById(r.sectionId);
      slotsHtml += `
        <div class="slot">
          <b>${r.courseCode}</b>
          <span>${sec.start} - ${sec.end}</span>
          <span class="muted">Room ${sec.room}</span>
        </div>
      `;
    });

    html += `
      <div class="day-col">
        <h4>${day}</h4>
        ${slotsHtml || '<p class="muted small">No classes</p>'}
      </div>
    `;
  });

  grid.innerHTML = html;
}

function initStudentTuition() {
  setupTopBar('student');
  const student = getCurrentStudent();
  const container = document.getElementById('tuitionContent');

  const statusClass = student.paid ? 'ok' : 'bad';
  const statusText = student.paid ? 'PAID — You can register.' : 'UNPAID — Registration blocked.';

  container.innerHTML = `
    <div class="status ${statusClass}">
      <span class="dot"></span> ${statusText}
    </div>
    <p class="muted small" style="margin-top:15px">Student: <b>${student.name}</b> (${student.id})</p>
  `;
}

// =======================================================
// 10. صفحات الأدمن
// =======================================================
function initAdminCourses() {
  setupTopBar('admin');
  const form = document.getElementById('courseForm');
  const tbody = document.getElementById('courseRows');
  let editMode = false;

  function renderCoursesTable() {
    let html = '';
    db.courses.forEach(function(c) {
      const sectionsCount = db.sections.filter(s => s.courseCode === c.code).length;
      html += `
        <tr>
          <td><b>${c.code}</b></td>
          <td>${c.name}</td>
          <td>${c.credits}</td>
          <td>${c.prereq || '—'}</td>
          <td>${sectionsCount}</td>
          <td>
            <button class="btn small edit-btn" data-code="${c.code}">Edit</button>
            <button class="btn small danger del-btn" data-code="${c.code}">Delete</button>
          </td>
        </tr>
      `;
    });
    tbody.innerHTML = html || '<tr><td colspan="6">No courses.</td></tr>';

    tbody.querySelectorAll('.edit-btn').forEach(function(btn) {
      btn.onclick = function() {
        const course = getCourseByCode(this.getAttribute('data-code'));
        document.getElementById('cCode').value = course.code;
        document.getElementById('cCode').readOnly = true;
        document.getElementById('cName').value = course.name;
        document.getElementById('cCredits').value = course.credits;
        document.getElementById('cPrereq').value = course.prereq || '';
        
        document.getElementById('courseFormTitle').textContent = 'Edit Course: ' + course.code;
        document.getElementById('courseSubmitBtn').textContent = 'Update Course';
        document.getElementById('cancelEditBtn').classList.remove('hidden');
        editMode = true;
      };
    });

    tbody.querySelectorAll('.del-btn').forEach(function(btn) {
      btn.onclick = function() {
        const code = this.getAttribute('data-code');
        if (confirm('Delete course ' + code + '?')) {
          db.courses = db.courses.filter(c => c.code !== code);
          db.sections = db.sections.filter(s => s.courseCode !== code);
          db.registrations = db.registrations.filter(r => r.courseCode !== code);
          saveDB();
          renderCoursesTable();
          alert('Course deleted');
        }
      };
    });
  }

  if (form) {
    form.onsubmit = function(e) {
      e.preventDefault();
      const code = document.getElementById('cCode').value.trim().toUpperCase();
      const name = document.getElementById('cName').value.trim();
      const credits = Number(document.getElementById('cCredits').value);
      const prereq = document.getElementById('cPrereq').value || null;

      if (editMode) {
        const course = getCourseByCode(code);
        course.name = name;
        course.credits = credits;
        course.prereq = prereq;
        alert('Course updated');
        resetCourseForm();
      } else {
        if (getCourseByCode(code)) return alert('Code exists');
        db.courses.push({ code: code, name: name, credits: credits, prereq: prereq });
        alert('Course added');
        form.reset();
      }
      saveDB();
      renderCoursesTable();
    };
  }

  function resetCourseForm() {
    form.reset();
    document.getElementById('cCode').readOnly = false;
    document.getElementById('courseFormTitle').textContent = 'Add New Course';
    document.getElementById('courseSubmitBtn').textContent = 'Add Course';
    document.getElementById('cancelEditBtn').classList.add('hidden');
    editMode = false;
  }

  const cancelBtn = document.getElementById('cancelEditBtn');
  if (cancelBtn) cancelBtn.onclick = resetCourseForm;

  renderCoursesTable();
}

function initAdminSections() {
  setupTopBar('admin');
  const form = document.getElementById('sectionForm');
  const tbody = document.getElementById('sectionRows');
  let editMode = false;

  const selectCourse = document.getElementById('sCourse');
  let optionsHtml = '';
  db.courses.forEach(c => { optionsHtml += `<option value="${c.code}">${c.code} - ${c.name}</option>`; });
  selectCourse.innerHTML = optionsHtml;

  function renderSectionsTable() {
    let html = '';
    db.sections.forEach(function(s) {
      html += `
        <tr>
          <td><b>${s.id}</b></td>
          <td>${s.courseCode}</td>
          <td>${s.day}</td>
          <td>${s.start} - ${s.end}</td>
          <td>${s.room}</td>
          <td>${getEnrolledCount(s.id)} / ${s.capacity}</td>
          <td>
            <button class="btn small edit-sec-btn" data-id="${s.id}">Edit</button>
            <button class="btn small danger del-sec-btn" data-id="${s.id}">Delete</button>
          </td>
        </tr>
      `;
    });
    tbody.innerHTML = html || '<tr><td colspan="7">No sections.</td></tr>';

    tbody.querySelectorAll('.edit-sec-btn').forEach(function(btn) {
      btn.onclick = function() {
        const sec = getSectionById(this.getAttribute('data-id'));
        selectCourse.value = sec.courseCode;
        document.getElementById('sDay').value = sec.day;
        document.getElementById('sStart').value = sec.start;
        document.getElementById('sEnd').value = sec.end;
        document.getElementById('sRoom').value = sec.room;
        document.getElementById('sCap').value = sec.capacity;

        document.getElementById('sectionSubmitBtn').textContent = 'Update Section';
        document.getElementById('cancelSectionEdit').classList.remove('hidden');
        window.scrollTo(0,0);
        editMode = true;
        form.setAttribute('data-edit-id', sec.id);
      };
    });

    tbody.querySelectorAll('.del-sec-btn').forEach(function(btn) {
      btn.onclick = function() {
        const id = this.getAttribute('data-id');
        if (confirm('Delete section?')) {
          db.sections = db.sections.filter(s => s.id !== id);
          db.registrations = db.registrations.filter(r => r.sectionId !== id);
          saveDB();
          renderSectionsTable();
          alert('Section deleted');
        }
      };
    });
  }

  if (form) {
    form.onsubmit = function(e) {
      e.preventDefault();
      const courseCode = selectCourse.value;
      const day = document.getElementById('sDay').value;
      const start = document.getElementById('sStart').value;
      const end = document.getElementById('sEnd').value;
      const room = document.getElementById('sRoom').value.trim();
      const capacity = Number(document.getElementById('sCap').value);

      if (editMode) {
        const sec = getSectionById(form.getAttribute('data-edit-id'));
        sec.courseCode = courseCode;
        sec.day = day; sec.start = start; sec.end = end; sec.room = room; sec.capacity = capacity;
        alert('Section updated');
        resetSecForm();
      } else {
        const newId = 'SEC-' + (db.sections.length + 1);
        db.sections.push({ id: newId, courseCode, day, start, end, room, capacity });
        alert('Section added');
        form.reset();
      }
      saveDB();
      renderSectionsTable();
    };
  }

  function resetSecForm() {
    form.reset();
    document.getElementById('sectionSubmitBtn').textContent = 'Add Section';
    document.getElementById('cancelSectionEdit').classList.add('hidden');
    editMode = false;
    form.removeAttribute('data-edit-id');
  }

  const cancelSecBtn = document.getElementById('cancelSectionEdit');
  if (cancelSecBtn) cancelSecBtn.onclick = resetSecForm;

  renderSectionsTable();
}

function initAdminStudents() {
  setupTopBar('admin');
  const form = document.getElementById('studentForm');
  const tbody = document.getElementById('studentRows');

  function renderStudentsTable() {
    let html = '';
    db.students.forEach(function(st) {
      const isPaid = st.paid ? '<span class="badge ok">Paid</span>' : '<span class="badge danger">Unpaid</span>';
      html += `
        <tr>
          <td><b>${st.id}</b></td>
          <td>${st.name}</td>
          <td>${isPaid}</td>
          <td>
            <input type="number" class="mini-input" value="${st.maxCredits}" id="max-${st.id}" style="width:50px">
            <button class="btn small save-max-btn" data-id="${st.id}">Save</button>
          </td>
          <td>${getStudentCredits(st.id)}</td>
          <td>
            <button class="btn small toggle-paid-btn" data-id="${st.id}">${st.paid ? 'Set Unpaid' : 'Set Paid'}</button>
            <button class="btn small danger del-st-btn" data-id="${st.id}">Delete</button>
          </td>
        </tr>
      `;
    });
    tbody.innerHTML = html || '<tr><td colspan="6">No students.</td></tr>';

    tbody.querySelectorAll('.toggle-paid-btn').forEach(function(btn) {
      btn.onclick = function() {
        const student = db.students.find(s => s.id === this.getAttribute('data-id'));
        student.paid = !student.paid;
        saveDB();
        renderStudentsTable();
        alert('Tuition status updated');
      };
    });

    tbody.querySelectorAll('.save-max-btn').forEach(function(btn) {
      btn.onclick = function() {
        const id = this.getAttribute('data-id');
        const val = Number(document.getElementById('max-' + id).value);
        if (val >= 1) {
          db.students.find(s => s.id === id).maxCredits = val;
          saveDB();
          alert('Credits updated');
        } else {
          alert('Must be >= 1');
        }
      };
    });

    tbody.querySelectorAll('.del-st-btn').forEach(function(btn) {
      btn.onclick = function() {
        const id = this.getAttribute('data-id');
        if (confirm('Delete student ' + id + '?')) {
          db.students = db.students.filter(s => s.id !== id);
          db.registrations = db.registrations.filter(r => r.studentId !== id);
          saveDB();
          renderStudentsTable();
          alert('Student deleted');
        }
      };
    });
  }

  if (form) {
    form.onsubmit = function(e) {
      e.preventDefault();
      const id = document.getElementById('stId').value.trim();
      const name = document.getElementById('stName').value.trim();
      const pass = document.getElementById('stPass').value;
      const max = Number(document.getElementById('stMax').value);

      if (db.students.some(s => s.id === id)) return alert('ID already exists');
      
      db.students.push({ id, name, password: pass, paid: false, maxCredits: max, completed: [] });
      saveDB();
      alert('Student added');
      form.reset();
      renderStudentsTable();
    };
  }

  renderStudentsTable();
}

function initAdminRegs() {
  setupTopBar('admin');
  const tbody = document.getElementById('regRows');
  let html = '';

  db.registrations.forEach(function(r, index) {
    const student = db.students.find(s => s.id === r.studentId);
    const course = getCourseByCode(r.courseCode);
    const section = getSectionById(r.sectionId);

    html += `
      <tr>
        <td><b>${r.studentId}</b></td>
        <td>${student ? student.name : 'Unknown'}</td>
        <td>${r.courseCode}</td>
        <td>${course ? course.name : 'Unknown'}</td>
        <td>${r.sectionId}</td>
        <td>${section ? section.day + ' ' + section.start : '—'}</td>
        <td><button class="btn small danger del-reg-btn" data-index="${index}">Remove</button></td>
      </tr>
    `;
  });

  tbody.innerHTML = html || '<tr><td colspan="7">No registrations.</td></tr>';

  tbody.querySelectorAll('.del-reg-btn').forEach(function(btn) {
    btn.onclick = function() {
      const idx = Number(this.getAttribute('data-index'));
      if (confirm('Remove this registration?')) {
        db.registrations.splice(idx, 1);
        saveDB();
        initAdminRegs();
        alert('Removed');
      }
    };
  });
}

function initAdminManagement() {
  setupTopBar('admin');
  const form = document.getElementById('adminForm');
  const tbody = document.getElementById('adminRows');
  const session = getSession();

  function renderAdmins() {
    let html = '';
    db.admins.forEach(function(a) {
      const isMe = a.username === session.id;
      html += `
        <tr>
          <td><b>${a.username}</b> ${isMe ? '<span class="badge ok">You</span>' : ''}</td>
          <td class="muted">******</td>
          <td>
            ${isMe ? '<span class="muted small">Current</span>' : `<button class="btn small danger del-admin-btn" data-user="${a.username}">Delete</button>`}
          </td>
        </tr>
      `;
    });
    tbody.innerHTML = html;

    tbody.querySelectorAll('.del-admin-btn').forEach(function(btn) {
      btn.onclick = function() {
        const user = this.getAttribute('data-user');
        if (db.admins.length <= 1) return alert('Cannot delete last admin');
        if (confirm('Delete admin?')) {
          db.admins = db.admins.filter(a => a.username !== user);
          saveDB();
          renderAdmins();
          alert('Admin deleted');
        }
      };
    });
  }

  if (form) {
    form.onsubmit = function(e) {
      e.preventDefault();
      const user = document.getElementById('aUser').value.trim();
      const pass = document.getElementById('aPass').value;
      const pass2 = document.getElementById('aPass2').value;

      if (pass !== pass2) return alert('Passwords do not match');
      if (db.admins.some(a => a.username === user)) return alert('Username exists');

      db.admins.push({ username: user, password: pass });
      saveDB();
      alert('Admin added');
      form.reset();
      renderAdmins();
    };
  }

  renderAdmins();
}

// =======================================================
// 11. تشغيل النظام (Router)
// =======================================================
window.addEventListener('DOMContentLoaded', function() {
  loadDB();
  setupFooter();
  
  setInterval(function() {
    const s = sessionStorage.getItem(SESSION_KEY);
    if (s) {
      const data = JSON.parse(s);
      if (Date.now() - data.lastActivity > SESSION_TIMEOUT) {
        sessionStorage.removeItem(SESSION_KEY);
        if (window.location.pathname.indexOf('index.html') === -1) {
          alert('Session expired. Please login again.');
          window.location.href = 'index.html';
        }
      }
    }
  }, 30000);

  const page = document.body.getAttribute('data-page');

  if (page === 'login') return initLogin();
  if (page === 'register') return initRegister();

  const role = page.indexOf('student') === 0 ? 'student' : 'admin';
  if (!checkAccess(role)) return;

  if (page === 'student-courses') initStudentCourses();
  else if (page === 'student-my-courses') initStudentMyCourses();
  else if (page === 'student-schedule') initStudentSchedule();
  else if (page === 'student-tuition') initStudentTuition();
  
  else if (page === 'admin-courses') initAdminCourses();
  else if (page === 'admin-sections') initAdminSections();
  else if (page === 'admin-students') initAdminStudents();
  else if (page === 'admin-registrations') initAdminRegs();
  else if (page === 'admin-management') initAdminManagement();
});

window.addEventListener('load', reportPerformance);