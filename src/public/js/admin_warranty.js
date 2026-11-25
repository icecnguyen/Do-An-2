let awStatusFilter = "ALL";

document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("warranty");

    if (!admin) {
        return;
    }

    renderAdminWarranties();
    setupAwFilters();
    setupAwModal();
});

function renderAdminWarranties() {
    const tbody = document.getElementById("adminWarrantyBody");

    if (!tbody) {
        return;
    }

    const list = DataLoader.getWarranties().filter(w => awStatusFilter === "ALL" || w.ticketStatus === awStatusFilter);
    tbody.innerHTML = "";

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;">Không có phiếu bảo hành nào.</td></tr>`;
        return;
    }

    list.forEach(w => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${w.ticketId}</td>
            <td class="code-cell">${w.orderId}</td>
            <td>${w.username}</td>
            <td>${w.issueType}</td>
            <td>${w.createdAt}</td>
            <td><span class="status-badge status-${w.ticketStatus}">${w.statusLabel || w.ticketStatus}</span></td>
            <td>
                <button type="button" class="btn btn-secondary btn-xs" onclick="openAwModal('${w.ticketId}')">Xử lý</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function setupAwFilters() {
    const pills = document.querySelectorAll("#awStatusFilters .filter-pill");
    pills.forEach(pill => {
        pill.addEventListener("click", () => {
            pills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            awStatusFilter = pill.getAttribute("data-status");
            renderAdminWarranties();
        });
    });
}

function openAwModal(ticketId) {
    const ticket = DataLoader.getWarranties().find(w => w.ticketId === ticketId);

    if (!ticket) {
        return;
    }

    document.getElementById("awTicketId").value = ticket.ticketId;
    document.getElementById("awInfoId").innerText = ticket.ticketId;
    document.getElementById("awInfoOrder").innerText = ticket.orderId;
    document.getElementById("awInfoType").innerText = ticket.issueType;
    document.getElementById("awInfoDesc").innerText = ticket.description;
    document.getElementById("awStaffNote").value = ticket.staffNote || "";

    const imgWrap = document.getElementById("awImgWrap");
    const imgEl = document.getElementById("awInfoImg");

    if (ticket.evidenceImage) {
        imgEl.src = ticket.evidenceImage;
        imgWrap.style.display = "block";
    } else {
        imgWrap.style.display = "none";
    }

    document.getElementById("awModal").classList.add("active");
}

function setupAwModal() {
    const modal = document.getElementById("awModal");
    const closeBtn = document.getElementById("closeAwModal");
    const rejectBtn = document.getElementById("awRejectBtn");
    const form = document.getElementById("awForm");

    const closeModal = () => modal.classList.remove("active");

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const ticketId = document.getElementById("awTicketId").value;
        const note = document.getElementById("awStaffNote").value.trim();

        if (!note) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Vui lòng nhập nội dung phản hồi hoặc Key đổi mới.`);
            return;
        }

        const list = DataLoader.getWarranties();
        const idx = list.findIndex(w => w.ticketId === ticketId);

        if (idx !== -1) {
            list[idx].ticketStatus = "resolved";
            list[idx].statusLabel = "Đã xử lý";
            list[idx].staffNote = note;
            localStorage.setItem("ai_warranties", JSON.stringify(list));
        }

        closeModal();
        renderAdminWarranties();
        showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã xử lý phiếu bảo hành ${ticketId}.`);
    });

    if (rejectBtn) {
        rejectBtn.addEventListener("click", () => {
            const ticketId = document.getElementById("awTicketId").value;
            const note = document.getElementById("awStaffNote").value.trim() || "Yêu cầu không đủ điều kiện bảo hành theo chính sách.";
            const list = DataLoader.getWarranties();
            const idx = list.findIndex(w => w.ticketId === ticketId);

            if (idx !== -1) {
                list[idx].ticketStatus = "cancelled";
                list[idx].statusLabel = "Từ chối";
                list[idx].staffNote = note;
                localStorage.setItem("ai_warranties", JSON.stringify(list));
            }

            closeModal();
            renderAdminWarranties();
            showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã từ chối phiếu ${ticketId}.`);
        });
    }
}

window.openAwModal = openAwModal;
