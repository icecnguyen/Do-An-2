let currentAdminUser = null;

document.addEventListener("DOMContentLoaded", async () => {
    currentAdminUser = await initAdminShell("inventory");

    if (!currentAdminUser) {
        return;
    }

    renderStockSummary();
    renderKeysTable();
    renderImportsTable();
    setupInventoryActions();
});

function renderStockSummary() {
    const tbody = document.getElementById("stockSummaryBody");

    if (!tbody) {
        return;
    }

    const services = DataLoader.getServices().filter(s => s.productType !== "UPGRADE_OWN");
    const keys = DataLoader.getKeys();
    tbody.innerHTML = "";

    services.forEach(s => {
        const svcKeys = keys.filter(k => k.serviceId === s.serviceId);
        const avail = svcKeys.filter(k => k.status === "available").length;
        const assigned = svcKeys.filter(k => k.status === "assigned").length;
        const faulty = svcKeys.filter(k => k.status === "faulty").length;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${s.serviceName}</strong></td>
            <td>${svcKeys.length}</td>
            <td><strong>${avail}</strong></td>
            <td>${assigned}</td>
            <td>${faulty}</td>
            <td>${avail === 0 ? `<span class="stock-warning">Hết hàng - Cần nhập thêm</span>` : `<span class="status-badge status-available">Sẵn sàng</span>`}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderKeysTable() {
    const tbody = document.getElementById("keysTableBody");
    const statusFilter = document.getElementById("keyStatusFilter").value;

    if (!tbody) {
        return;
    }

    const keys = DataLoader.getKeys().filter(k => statusFilter === "ALL" || k.status === statusFilter);
    tbody.innerHTML = "";

    if (keys.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b;">Chưa có mã Key nào phù hợp.</td></tr>`;
        return;
    }

    const labels = { available: "Còn trống", assigned: "Đã cấp", faulty: "Key lỗi" };

    keys.forEach(k => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${k.keyId}</td>
            <td>${k.serviceName}</td>
            <td><code style="font-size:12px;">${k.keyValue}</code></td>
            <td class="code-cell">${k.assignedOrderId || "-"}</td>
            <td><span class="status-badge status-${k.status}">${labels[k.status] || k.status}</span></td>
            <td>
                <div class="table-actions">
                    ${k.status === "available" ? `<button type="button" class="btn-danger-outline btn-xs" onclick="markKeyFaulty('${k.keyId}')">Báo lỗi</button>` : ""}
                    ${k.status !== "assigned" ? `<button type="button" class="btn btn-secondary btn-xs" onclick="deleteKey('${k.keyId}')">Xóa</button>` : ""}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderImportsTable() {
    const tbody = document.getElementById("importsTableBody");

    if (!tbody) {
        return;
    }

    const imports = DataLoader.getImports();
    tbody.innerHTML = "";

    imports.forEach(imp => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${imp.billId}</td>
            <td>${imp.importDate}</td>
            <td>${imp.supplierName}</td>
            <td>${imp.serviceName}</td>
            <td>${imp.quantity}</td>
            <td class="amount-cell">${Number(imp.totalCost).toLocaleString("vi-VN")} đ</td>
        `;
        tbody.appendChild(tr);
    });
}

function markKeyFaulty(keyId) {
    const keys = DataLoader.getKeys();
    const idx = keys.findIndex(k => k.keyId === keyId);

    if (idx === -1) {
        return;
    }

    keys[idx].status = "faulty";
    localStorage.setItem("ai_keys", JSON.stringify(keys));
    renderStockSummary();
    renderKeysTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã gắn nhãn Key lỗi cho ${keyId}.`);
}

function deleteKey(keyId) {
    const keys = DataLoader.getKeys().filter(k => k.keyId !== keyId);
    localStorage.setItem("ai_keys", JSON.stringify(keys));
    renderStockSummary();
    renderKeysTable();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã xóa ${keyId} khỏi kho.`);
}

function setupInventoryActions() {
    const filterEl = document.getElementById("keyStatusFilter");

    if (filterEl) {
        filterEl.addEventListener("change", renderKeysTable);
    }

    const modal = document.getElementById("importModal");
    const openBtn = document.getElementById("openImportModalBtn");
    const closeBtn = document.getElementById("closeImportModal");
    const cancelBtn = document.getElementById("cancelImportModal");
    const form = document.getElementById("importForm");

    const supSelect = document.getElementById("impSupplier");
    const svcSelect = document.getElementById("impService");
    const unitInput = document.getElementById("impUnitPrice");
    const keysInput = document.getElementById("impKeysText");
    const totalPreview = document.getElementById("impTotalPreview");

    const updateCostPreview = () => {
        const lines = keysInput.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const unit = Number(unitInput.value) || 0;
        totalPreview.value = `${(lines.length * unit).toLocaleString("vi-VN")} đ (${lines.length} mục)`;
    };

    if (unitInput) {
        unitInput.addEventListener("input", updateCostPreview);
    }
    if (keysInput) {
        keysInput.addEventListener("input", updateCostPreview);
    }

    const closeModal = () => {
        modal.classList.remove("active");
        form.reset();
        totalPreview.value = "0 đ";
    };

    if (openBtn) {
        openBtn.addEventListener("click", () => {
            supSelect.innerHTML = "";
            DataLoader.getSuppliers().forEach(sup => {
                const opt = document.createElement("option");
                opt.value = sup.supplierId;
                opt.textContent = sup.supplierName;
                supSelect.appendChild(opt);
            });

            svcSelect.innerHTML = "";
            DataLoader.getServices().filter(s => s.productType !== "UPGRADE_OWN").forEach(svc => {
                const opt = document.createElement("option");
                opt.value = svc.serviceId;
                opt.textContent = svc.serviceName;
                svcSelect.appendChild(opt);
            });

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

        const supplierId = supSelect.value;
        const serviceId = svcSelect.value;
        const unitPrice = Number(unitInput.value);
        const keyLines = keysInput.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const note = document.getElementById("impNote").value.trim();

        if (!supplierId || !serviceId || isNaN(unitPrice) || unitPrice <= 0 || keyLines.length === 0) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Vui lòng nhập đầy đủ đơn giá vốn và danh sách Key.`);
            return;
        }

        const existingKeys = DataLoader.getKeys();
        const duplicate = keyLines.find(val => existingKeys.some(k => k.keyValue === val));

        if (duplicate) {
            showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Mã key bị trùng lặp trong kho: ${duplicate}`);
            return;
        }

        const supplier = DataLoader.getSuppliers().find(s => s.supplierId === supplierId);
        const service = DataLoader.getServiceById(serviceId);
        const now = new Date();
        const pad = n => String(n).padStart(2, "0");
        const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
        const dateTimeStr = `${dateStr} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        keyLines.forEach((val, idx) => {
            existingKeys.unshift({
                keyId: `KEY-${Date.now().toString().slice(-4)}${idx + 1}`,
                serviceId,
                serviceName: service ? service.serviceName : serviceId,
                keyValue: val,
                status: "available",
                assignedOrderId: "",
                createdAt: dateStr
            });
        });
        localStorage.setItem("ai_keys", JSON.stringify(existingKeys));

        const imports = DataLoader.getImports();
        imports.unshift({
            billId: `PN-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${Math.floor(10 + Math.random() * 90)}`,
            supplierId,
            supplierName: supplier ? supplier.supplierName : supplierId,
            serviceId,
            serviceName: service ? service.serviceName : serviceId,
            quantity: keyLines.length,
            importPrice: unitPrice,
            totalCost: keyLines.length * unitPrice,
            staffName: currentAdminUser ? currentAdminUser.username : "admin01",
            importDate: dateTimeStr,
            note
        });
        localStorage.setItem("ai_imports", JSON.stringify(imports));

        closeModal();
        renderStockSummary();
        renderKeysTable();
        renderImportsTable();
        showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã nhập kho thành công ${keyLines.length} Key!`);
    });
}

window.markKeyFaulty = markKeyFaulty;
window.deleteKey = deleteKey;
