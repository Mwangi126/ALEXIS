document.addEventListener("DOMContentLoaded", function () {
  // ===============================
  // 🔐 LOGIN CHECK
  // ===============================
  const loggedIn = localStorage.getItem("loggedIn");
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  let users = JSON.parse(localStorage.getItem("users")) || [];

  // Default admin
  if (!users.find(u => u.username === "admin")) {
    users.push({ username: "admin", password: "admin123", role: "admin", profilePic: "" });
    localStorage.setItem("users", JSON.stringify(users));
  }

  if (!loggedIn || !currentUser) {
    window.location.href = "login.html";
    return;
  }

  const role = currentUser.role;

  // ===============================
  // ELEMENTS
  // ===============================
  const form = document.getElementById("productForm");
  const productList = document.getElementById("productList");
  const salesForm = document.getElementById("salesForm");
  const productSelect = document.getElementById("productSelect");
  const salesList = document.getElementById("salesList");
  const logoutBtn = document.getElementById("logoutBtn");
  const chartCategory = document.getElementById("chartCategory");
  const dashboardWelcome = document.getElementById("dashboardWelcome");
  const profileNameDisplay = document.getElementById("profileNameDisplay");
  const profilePicSidebar = document.getElementById("profilePicSidebar");
  const profilePicPreview = document.getElementById("profilePicPreview");
  const profileNameInput = document.getElementById("profileName");
  const profilePicInput = document.getElementById("profilePicInput");
  const profileForm = document.getElementById("profileForm");

  let products = JSON.parse(localStorage.getItem("products")) || [];
  let sales = JSON.parse(localStorage.getItem("sales")) || [];

  // ===============================
  // DASHBOARD INFO
  // ===============================
  dashboardWelcome.textContent = `Welcome, ${currentUser.username}`;
  profileNameDisplay.textContent = currentUser.username;
  profilePicSidebar.src = currentUser.profilePic || "default.png";
  profilePicPreview.src = currentUser.profilePic || "default.png";

  // ===============================
  // SAVE DATA
  // ===============================
  function saveData() {
    localStorage.setItem("products", JSON.stringify(products));
    localStorage.setItem("sales", JSON.stringify(sales));
    users.forEach((u, i) => {
      if (u.username === currentUser.username) users[i] = currentUser;
    });
    localStorage.setItem("users", JSON.stringify(users));
  }

  // ===============================
  // RENDER PRODUCTS
  // ===============================
  function renderProducts() {
    productList.innerHTML = "";
    productSelect.innerHTML = "<option value=''>Select Product</option>";

    products.forEach((product, index) => {
      const profit = product.sellPrice - product.buyPrice;
      const deleteBtn = role === "admin"
        ? `<button onclick="deleteProduct(${index})">Delete</button>` : "";
      const profitCell = role === "admin" ? `Ksh ${profit}` : "";

      const row = `
        <tr>
          <td>${product.name}</td>
          <td>${product.category}</td>
          <td>Ksh ${product.buyPrice}</td>
          <td>Ksh ${product.sellPrice}</td>
          <td ${product.quantity < 10 ? "style='color:red;font-weight:bold'" : ""}>
            ${product.quantity}
          </td>
          <td>${profitCell}</td>
          <td>${deleteBtn}</td>
        </tr>
      `;
      productList.innerHTML += row;
      productSelect.innerHTML += `<option value="${index}">${product.name} (Stock: ${product.quantity})</option>`;
    });

    updateDashboard();
  }

  // ===============================
  // ADD/UPDATE PRODUCT
  // ===============================
  if (form && role === "admin") {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const name = document.getElementById("name").value;
      const category = document.getElementById("category").value;
      const buyPrice = Number(document.getElementById("buyPrice").value);
      const sellPrice = Number(document.getElementById("sellPrice").value);
      const quantity = Number(document.getElementById("quantity").value);

      const existing = products.find(p => p.name === name && p.category === category);
      if (existing) {
        existing.buyPrice = buyPrice;
        existing.sellPrice = sellPrice;
        existing.quantity += quantity;
      } else {
        products.push({ name, category, buyPrice, sellPrice, quantity });
      }

      saveData();
      renderProducts();
      form.reset();
    });
  }

  // ===============================
  // RECORD SALE
  // ===============================
  salesForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const productIndex = Number(productSelect.value);
    const qtySold = Number(document.getElementById("saleQty").value);
    if (isNaN(productIndex) || qtySold <= 0) return;

    const product = products[productIndex];
    if (qtySold > product.quantity) {
      alert("Not enough stock!");
      return;
    }

    product.quantity -= qtySold;
    const sale = {
      name: product.name,
      category: product.category,
      quantity: qtySold,
      revenue: qtySold * product.sellPrice,
      profit: qtySold * (product.sellPrice - product.buyPrice),
      date: new Date().toLocaleDateString(),
      soldBy: currentUser.username
    };

    sales.push(sale);
    saveData();
    renderProducts();
    renderSales();
    if (role === "admin") renderProfitChart();
    salesForm.reset();
  });

 function renderSales() {
  salesList.innerHTML = "";
  const headerRow = document.getElementById("salesHeaderRow");
  const filter = document.getElementById("salesFilter")?.value || "all";

  const today = new Date();
  let filteredSales = sales;

  if (filter === "today") {
    const todayStr = today.toLocaleDateString();
    filteredSales = sales.filter(s => s.date === todayStr);
  }

  if (filter === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
    filteredSales = sales.filter(s => new Date(s.date) >= weekAgo);
  }

  if (filter === "month") {
    filteredSales = sales.filter(s => {
      const saleDate = new Date(s.date);
      return (
        saleDate.getMonth() === today.getMonth() &&
        saleDate.getFullYear() === today.getFullYear()
      );
    });
  }

  const salesFilter = document.getElementById("salesFilter");
if (salesFilter) {
  salesFilter.addEventListener("change", renderSales);
}
  // Build header based on role
  if (role === "admin") {
    headerRow.innerHTML = `
      <th>Category</th>
      <th>Product</th>
      <th>Qty</th>
      <th>Revenue</th>
      <th>Profit</th>
      <th>Sold By</th>
      <th>Date</th>
      <th>Action</th>
    `;
  } else {
    headerRow.innerHTML = `
      <th>Category</th>
      <th>Product</th>
      <th>Qty</th>
      <th>Revenue</th>
      <th>Sold By</th>
      <th>Date</th>
    `;
  }

  filteredSales.forEach((sale, index) => {

    if (role === "admin") {
      const row = `
        <tr>
          <td>${sale.category}</td>
          <td>${sale.name}</td>
          <td>${sale.quantity}</td>
          <td>Ksh ${sale.revenue}</td>
          <td>Ksh ${sale.profit}</td>
          <td>${sale.soldBy}</td>
          <td>${sale.date}</td>
          <td>
  <button onclick="generateInvoice(${index})">Invoice</button>
<button onclick="generateReceipt(${index})">Receipt</button>
  <button onclick="deleteSale(${index})">Delete</button>
</td>
        </tr>
      `;
      salesList.innerHTML += row;

    } else {
      const row = `
        <tr>
          <td>${sale.category}</td>
          <td>${sale.name}</td>
          <td>${sale.quantity}</td>
          <td>Ksh ${sale.revenue}</td>
          <td>${sale.soldBy}</td>
          <td>${sale.date}</td>
        </tr>
      `;
      salesList.innerHTML += row;
    }
  });
}
//======================
// invoice 
//====================
function generateInvoice(index){

const { jsPDF } = window.jspdf

const sales = JSON.parse(localStorage.getItem("sales")) || []
const sale = sales[index]

const doc = new jsPDF()

let invoiceNumber = getInvoiceNumber()

doc.setFontSize(18)
doc.text("ALEXIS SHOP", 80,20)

doc.setFontSize(12)

doc.text("Invoice No: "+invoiceNumber,20,40)
doc.text("Product: "+sale.name,20,60)
doc.text("Category: "+sale.category,20,70)
doc.text("Quantity: "+sale.quantity,20,80)
doc.text("Total: Ksh "+sale.revenue,20,90)
doc.text("Profit: Ksh "+sale.profit,20,100)
doc.text("Sold By: "+sale.soldBy,20,110)
doc.text("Date: "+sale.date,20,120)

doc.save("Invoice_"+invoiceNumber+".pdf")

}
//====================
//reciept
//===================
function generateReceipt(index){

const { jsPDF } = window.jspdf

const sales = JSON.parse(localStorage.getItem("sales")) || []
const sale = sales[index]

const doc = new jsPDF({
orientation:"portrait",
unit:"mm",
format:[80,150]
})

doc.setFontSize(12)

doc.text("ALEXIS SHOP",25,10)
doc.text("Lodwar Town",25,16)

doc.text("----------------------------",10,22)

doc.text("Product: "+sale.product,10,30)
doc.text("Qty: "+sale.qty,10,38)
doc.text("Total: "+sale.revenue,10,46)

doc.text("----------------------------",10,54)

doc.text("Served By: "+sale.soldBy,10,62)
doc.text(sale.date,10,70)

doc.text("Thank You!",25,85)

doc.save("Receipt.pdf")

}
  // ===============================
  // DASHBOARD
  // ===============================
  function updateDashboard() {
    const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
    const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);
    const today = new Date().toLocaleDateString();
    const todaySales = sales.filter(s => s.date === today).reduce((sum, s) => sum + s.revenue, 0);
    const lowStock = products.filter(p => p.quantity < 10).length;

    animateValue("totalStock", 0, totalStock, 800);
    if (role === "admin") {
  animateValue("totalProfit", 0, totalProfit, 800, "Ksh ");
}
    animateValue("todaySales", 0, todaySales, 800, "Ksh ");
    document.getElementById("lowStock").textContent = `${lowStock} Items`;
  }

  // ===============================
  // PROFIT CHART
  // ===============================
  function getMonthlyProfitData() {
    const monthlyProfits = Array(12).fill(0);
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const selectedCategory = chartCategory ? chartCategory.value : "All";

    sales.forEach(sale => {
      if (selectedCategory !== "All" && sale.category !== selectedCategory) return;
      const saleDate = new Date(sale.date);
      monthlyProfits[saleDate.getMonth()] += sale.profit;
    });

    return { monthNames, monthlyProfits };
  }

  function renderProfitChart() {
    const ctx = document.getElementById("profitChart").getContext("2d");
    const { monthNames, monthlyProfits } = getMonthlyProfitData();
    if (window.profitChartInstance) window.profitChartInstance.destroy();

    window.profitChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: monthNames,
        datasets: [{
          label: "Profit (Ksh)",
          data: monthlyProfits,
          backgroundColor: "rgba(0,198,255,0.7)",
          borderRadius: 6
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  if (chartCategory && role === "admin") {
    chartCategory.addEventListener("change", renderProfitChart);
  }

  // ===============================
  // SIDEBAR NAV
  // ===============================
  const sidebarItems = document.querySelectorAll(".sidebar ul li");
  const sections = [
    document.getElementById("dashboardSection"),
    document.getElementById("inventorySection"),
    document.getElementById("salesSection"),
    document.getElementById("profileSection")
  ];

  function showSection(index, element) {
    sidebarItems.forEach(item => item.classList.remove("active"));
    sections.forEach(section => section.style.display = "none");
    sidebarItems[index].classList.add("active");
    sections[index].style.display = "block";
    localStorage.setItem("lastSection", index);
  }

  sidebarItems.forEach((item, index) => item.addEventListener("click", () => showSection(index, item)));
  const lastSection = localStorage.getItem("lastSection");
  showSection(lastSection ? Number(lastSection) : 0, sidebarItems[lastSection || 0]);

  // ===============================
  // LOGOUT
  // ===============================
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
  });

  // ===============================
  // PROFILE UPDATE
  // ===============================
  profileForm.addEventListener("submit", (e) => {
    e.preventDefault();
    currentUser.username = profileNameInput.value;
    const file = profilePicInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function () {
        currentUser.profilePic = reader.result;
        profilePicSidebar.src = reader.result;
        profilePicPreview.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
    profileNameDisplay.textContent = currentUser.username;
    saveData();
    alert("Profile Updated!");
  });

  // ===============================
// DELETE PRODUCT (ADMIN ONLY)
// ===============================
window.deleteProduct = function (index) {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "admin") {
    alert("Access denied! Only admin can delete products.");
    return;
  }

  if (!confirm("Delete this product?")) return;

  products.splice(index, 1);
  saveData();
  renderProducts();
};

 // ===============================
// DELETE SALE (ADMIN ONLY)
// ===============================
window.deleteSale = function (index) {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "admin") {
    alert("Access denied! Only admin can delete sales.");
    return;
  }

  if (!confirm("Delete this sale record?")) return;

  sales.splice(index, 1);
  saveData();
  renderSales();
  updateDashboard();
  renderProfitChart();
};

  // ===============================
// CLEAR ALL SALES (ADMIN ONLY)
// ===============================
window.clearAllSales = function () {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "admin") {
    alert("Access denied! Only admin can clear sales history.");
    return;
  }

  if (!confirm("Are you sure you want to clear ALL sales history?")) return;

  sales = [];
  saveData();
  renderSales();
  updateDashboard();
  renderProfitChart();
};

  // ===============================
  // INITIAL RENDER
  // ===============================
  renderProducts();
  renderSales();
  if (role === "admin") renderProfitChart();
});

function animateValue(id, start, end, duration, prefix = "") {
  const obj = document.getElementById(id);
  let startTime = null;

  function step(timestamp) {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    obj.textContent = prefix + Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  }

  window.requestAnimationFrame(step);
}

window.generateInvoice = function (index) {
  const sale = sales[index];

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Alexis POS System", 20, 20);

  doc.setFontSize(12);
  doc.text(`Date: ${sale.date}`, 20, 35);
  doc.text(`Sold By: ${sale.soldBy}`, 20, 45);

  doc.line(20, 50, 190, 50);

  doc.text(`Product: ${sale.name}`, 20, 65);
  doc.text(`Category: ${sale.category}`, 20, 75);
  doc.text(`Quantity: ${sale.quantity}`, 20, 85);
  doc.text(`Revenue: Ksh ${sale.revenue}`, 20, 95);
  doc.text(`Profit: Ksh ${sale.profit}`, 20, 105);

  doc.line(20, 115, 190, 115);

  doc.setFontSize(14);
  doc.text(`Total Paid: Ksh ${sale.revenue}`, 20, 130);

  doc.save(`Invoice_${sale.name}_${sale.date}.pdf`);
};
window.printReceipt = function (index) {
  const sale = sales[index];

  const receiptWindow = window.open("", "PRINT", "height=600,width=400");

  receiptWindow.document.write(`
    <html>
      <head>
        <title>Receipt</title>
        <style>
          body {
            font-family: monospace;
            width: 250px;
            margin: auto;
          }
          h2 {
            text-align: center;
          }
          hr {
            border: 1px dashed #000;
          }
        </style>
      </head>
      <body>
        <h2>ALEXIS STORE</h2>
        <p>Date: ${sale.date}</p>
        <p>Sold By: ${sale.soldBy}</p>
        <hr>
        <p>${sale.name}</p>
        <p>Qty: ${sale.quantity}</p>
        <p>Price: Ksh ${sale.revenue}</p>
        <hr>
        <h3>Total: Ksh ${sale.revenue}</h3>
        <hr>
        <p style="text-align:center;">Thank you!</p>
      </body>
    </html>
  `);

  receiptWindow.document.close();
  receiptWindow.focus();
  receiptWindow.print();
  receiptWindow.close();
};