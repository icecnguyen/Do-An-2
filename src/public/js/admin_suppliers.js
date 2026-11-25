document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("suppliers");

    if (!admin) {
        return;
    }

    renderSuppliersTable();
    setupSupplierModal();
});

function renderSuppliersTable() {
    const tbody = document.getElementById("suppliersTableBody");

    if (!tbody) {
        return;
    }

    const list = DataLoader.getSuppliers();
    tbody.innerHTML = "";

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;">Chưa có nhà cung cấp nào.</td></tr>`;
        return;
    }

    list.forEach(s => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${s.supplierId}</td>
            <td><strong>${s.supplierName}</strong></td>
            <td>${s.contactPerson || "-"}</td>
            <td>${s.email}</td>
            <td>${s.phone}</td>
            <td>${s.note || "-"}</td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-xs" onclick="openEditSupplier('${s.supplierId}')">Sửa</button>
                    <button type="button" class="btn-danger-outline btn-xs" onclick="deleteSupplier('${s.supplierId}')">Xóa</button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function setupSupplierModal() {
    const modal = document.getElementById("supModal");
    const openBtn = document.getElementById("openSupModalBtn");
    const closeBtn = document.getElementById("closeSupModal");
    const cancelBtn = document.getElementById("cancelSupModal");
    const form = document.getElementById("supForm");

    const closeModal = () => {
        modal.classList.remove("active");
        form.reset();
        document.getElementById("editSupId").value = "";
    };

    if (openBtn) {
        openBtn.addEventListener("click", () => {
            document.getElementById("supModalTitle").innerText = "Thêm nhà cung cấp mới";
            document.getElementById("editSupId").value = "";
            form.reset();
            modal.classList.add("active");
        });
    }
    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }
    if (cancelBtn) {
        cancelBtn.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const editId = document.getElementById("editSupId").value;
        const supplierName = document.getElementById("supName").value.trim();
        const contactPerson = document.getElementById("supContact").value.trim();
        const email = document.getElementById("supEmail").value.trim();
        const phone = document.getElementById("supPhone").value.trim();
        const note = document.getElementById("supNote").value.trim();

        if (!supplierName || !email || !phone) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Tên nhà cung cấp và thông tin liên hệ không được để trống.`);
            return;
        }

        const list = DataLoader.getSuppliers();

        if (editId) {
            const idx = list.findIndex(s => s.supplierId === editId);
            if (idx !== -1) {
                list[idx] = { ...list[idx], supplierName, contactPerson, email, phone, note };
            }
            showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã cập nhật ${supplierName}.`);
        } else {
            list.push({
                supplierId: `NCC-${Date.now().toString().slice(-3)}`,
                supplierName,
                contactPerson,
                email,
                phone,
                note
            });
            showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã thêm nhà cung cấp ${supplierName}.`);
        }

        localStorage.setItem("ai_suppliers", JSON.stringify(list));
        closeModal();
        renderSuppliersTable();
    });
}

function openEditSupplier(supplierId) {
    const sup = DataLoader.getSuppliers().find(s => s.supplierId === supplierId);

    if (!sup) {
        return;
    }

    document.getElementById("supModalTitle").innerText = `Sửa: ${sup.supplierName}`;
    document.getElementById("editSupId").value = sup.supplierId;
    document.getElementById("supName").value = sup.supplierName;
    document.getElementById("supContact").value = sup.contactPerson || "";
    document.getElementById("supEmail").value = sup.email;
    document.getElementById("supPhone").value = sup.phone;
    document.getElementById("supNote").value = sup.note || "";

    document.getElementById("supModal").classList.add("active");
}

function deleteSupplier(supplierId) {
    const list = DataLoader.getSuppliers().filter(s => s.supplierId !== supplierId);
    localStorage.setItem("ai_suppliers", JSON.stringify(list));
    renderSuppliersTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã xóa nhà cung cấp ${supplierId}.`);
}

window.openEditSupplier = openEditSupplier;
window.deleteSupplier = deleteSupplier;
