/**
 * ✅ 1. FIREBASE CONFIGURATION & INITIALIZATION
 */
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    const firebaseConfig = {
        apiKey: "AIzaSyDQ8DAwqC3wuxtToJTwO9DOD6EP_iHAJMM",
        authDomain: "piyaridukan-db.firebaseapp.com",
        databaseURL: "https://piyaridukan-db-default-rtdb.asia-southeast1.firebasedatabase.app/",
        projectId: "piyaridukan-db",
        storageBucket: "gs://piyari-dukan-db-bucket-00",
        messagingSenderId: "986069885722",
        appId: "1:986069885722:web:e06c15dfa39d367ef3c2a3",
        measurementId: "G-GMYGX1GFG7"
    };
    firebase.initializeApp(firebaseConfig);
}

window.database = firebase.database();

let selectedSize = "";
let selectedColor = ""; 
let currentProduct = null;

/**
 * ✨ ADDITION: SHOW/HIDE LOADING
 * یہ فنکشن ڈیٹا لوڈ ہونے کے دوران میسج دکھائے گا
 */
function toggleLoader(show, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (show) {
        container.innerHTML = `<div class="loader-box" style="text-align:center; padding:50px; width:100%;">
            <p>لوڈ ہو رہا ہے، براہ کرم انتظار کریں...</p>
        </div>`;
    }
}

/**
 * ✅ 2. MAIN ROUTER (initApp)
 */
function initApp() {
    const productContainer = document.getElementById("productList");
    const productDetailName = document.getElementById("productName");
    const cartItemsContainer = document.getElementById("cartItems");

    if (productContainer) {
        loadAllProducts();
        loadCategories();
    }
    
    if (productDetailName) {
        loadProductDetails();
    }

    if (cartItemsContainer) {
        displayCartItems();
    }

    try {
        if (typeof firebase.auth === "function") {
            firebase.auth().onAuthStateChanged((user) => {
                const adminBtn = document.getElementById("adminOnlyButton");
                const adminLoginLink = document.getElementById("adminLoginLink");
                const userProfileLink = document.getElementById("userProfileLink");
                const adminEmail = "m-ayazahmed@hotmail.com"; 

                if (user) {
                    if (user.email === adminEmail) {
                        if (adminBtn) adminBtn.style.display = "block";
                        if (adminLoginLink) adminLoginLink.style.display = "none";
                        if (userProfileLink) userProfileLink.style.display = "none";
                    } else {
                        if (adminBtn) adminBtn.style.display = "none";
                        if (adminLoginLink) adminLoginLink.style.display = "none";
                        if (userProfileLink) {
                            userProfileLink.style.display = "inline";
                            userProfileLink.innerText = "Hi, " + (user.displayName || "Customer");
                        }
                    }
                } else {
                    if (adminBtn) adminBtn.style.display = "none";
                    if (userProfileLink) userProfileLink.style.display = "none";
                    if (adminLoginLink) adminLoginLink.style.display = "inline";
                }
            });
        }
    } catch (error) {
        console.error("Auth Error:", error);
    }

    updateCartUI();
    updateCartCount();
}

/**
 * ✅ 3. DISPLAY CART ITEMS
 */
window.displayCartItems = function() {
    const container = document.getElementById("cartItems");
    if (!container) return;

    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    container.innerHTML = "";

    if (cart.length === 0) {
        container.innerHTML = `<p style="text-align:center; padding:20px;">Your cart is empty.</p>`;
        return;
    }

    cart.forEach((item, index) => {
        container.innerHTML += `
            <div class="cart-item" style="display:flex; align-items:center; border-bottom:1px solid #eee; padding:10px; margin-bottom:10px;">
                <img src="${item.image}" width="60" height="60" style="border-radius:5px; object-fit:cover;">
                <div style="flex:1; margin-left:15px;">
                    <h4 style="margin:0;">${item.name}</h4>
                    <p style="margin:5px 0; color:#666;">${item.price} | Size: ${item.size} | Color: <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:${item.color}; border:1px solid #ddd;"></span> ${item.color || 'N/A'}</p>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <button onclick="changeQty(${index}, -1)" style="padding:2px 8px; cursor:pointer;">-</button>
                        <span>${item.qty || 1}</span>
                        <button onclick="changeQty(${index}, 1)" style="padding:2px 8px; cursor:pointer;">+</button>
                    </div>
                </div>
                <button onclick="removeItem(${index})" style="color:red; background:none; border:none; cursor:pointer; font-weight:bold;">Remove</button>
            </div>`;
    });
};

/**
 * ✅ 4. CHANGE QUANTITY & REMOVE ITEM
 */
window.changeQty = function(index, delta) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart[index].qty = (cart[index].qty || 1) + delta;
    if (cart[index].qty < 1) cart[index].qty = 1;
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCartItems();
    updateCartUI();
};

window.removeItem = function(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCartItems();
    updateCartUI();
    updateCartCount();
};

/**
 * ✅ 5. UPDATE CART UI
 */
window.updateCartUI = function() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    let subtotal = 0;
    
    cart.forEach(item => {
        const price = parseInt(item.price.toString().replace(/[^0-9]/g, '')) || 0;
        const qty = parseInt(item.qty) || 1;
        subtotal += (price * qty);
    });

    const shippingRadio = document.querySelector('input[name="delivery"]:checked');
    let shipping = shippingRadio ? parseInt(shippingRadio.value) : 150;

    const shippingDisplayEl = document.getElementById('shippingDisplay');
    if (subtotal >= 1500) {
        shipping = 0;
        if (shippingDisplayEl) {
            shippingDisplayEl.innerText = "FREE Shipping";
            shippingDisplayEl.style.color = "green";
        }
    } else {
        if (shippingDisplayEl) {
            shippingDisplayEl.innerText = "Rs. " + shipping;
            shippingDisplayEl.style.color = "black";
        }
    }

    if (document.getElementById('cartSubtotal')) document.getElementById('cartSubtotal').innerText = "Rs. " + subtotal;
    if (document.getElementById('cartTotal')) document.getElementById('cartTotal').innerText = subtotal + shipping;
};

/**
 * ✅ 6. UPDATE CART COUNT
 */
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const countEl = document.getElementById("cartCount") || document.querySelector(".cart-count");
    if (countEl) countEl.innerText = cart.length;
}

/**
 * ✅ 7. LOAD CATEGORIES
 */
function loadCategories() {
    const categoryContainer = document.getElementById("categories");
    if (!categoryContainer) return;

    database.ref('products').once('value', (snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        const categories = [...new Set(Object.values(data).map(p => p.category))];
        categoryContainer.innerHTML = `<button class="cat-btn active" onclick="filterByCategory('all', this)">All</button>`;

        categories.forEach(cat => {
            if (cat) {
                categoryContainer.innerHTML += `<button class="cat-btn" onclick="filterByCategory('${cat}', this)">${cat}</button>`;
            }
        });
    });
}

/**
 * ✅ 8. FILTER BY CATEGORY
 */
window.filterByCategory = function(category, btnElement) {
    document.querySelectorAll(".cat-btn").forEach(btn => btn.classList.remove("active"));
    if(btnElement) btnElement.classList.add("active");

    const container = document.getElementById("productList");
    toggleLoader(true, "productList"); // ✨ لوڈنگ شروع

    database.ref('products').once('value', (snapshot) => {
        const data = snapshot.val();
        if(!container || !data) return;

        container.innerHTML = "";
        Object.values(data).forEach(p => {
            if (category === 'all' || p.category === category) {
                const img = (p.images && p.images[0]) ? p.images[0] : 'assets/placeholder.png';
                container.innerHTML += `
                    <div class="card">
                        <a href="product-268651681860.html?id=${p.id}">
                            <img src="${img}" alt="${p.name}">
                            <h3>${p.name}</h3>
                            <p>Rs. ${p.price}</p>
                            <button class="cards-button">View Details</button>
                        </a>
                    </div>`;
            }
        });
    });
};

/**
 * ✅ 9. LOAD ALL PRODUCTS
 */
function loadAllProducts() {
    toggleLoader(true, "productList"); // ✨ لوڈنگ شروع
    database.ref('products').on('value', (snapshot) => {
        const container = document.getElementById("productList");
        if (!container) return;
        const data = snapshot.val();
        container.innerHTML = "";
        if (data) {
            Object.values(data).forEach(p => {
                const img = (p.images && p.images[0]) ? p.images[0] : 'assets/placeholder.png';
                container.innerHTML += `
                    <div class="card">
                        <a href="product-268651681860.html?id=${p.id}">
                            <img src="${img}" alt="${p.name}">
                            <h3>${p.name}</h3>
                            <p>Rs. ${p.price || 'N/A'}</p>
                            <button class="cards-button">View Details</button>
                        </a>
                    </div>`;
            });
        }
    });
}

/**
 * ✅ 10. LOAD PRODUCT DETAILS
 */
function loadProductDetails() {
    const productId = new URLSearchParams(window.location.search).get("id");
    if (!productId) return;

    database.ref('products').orderByChild('id').equalTo(productId).on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const key = Object.keys(data)[0];
            currentProduct = data[key];
            renderProductUI();
            
            if (currentProduct.category) {
                loadRelatedProducts(currentProduct.category, currentProduct.id);
            }
        }
    });
}

/**
 * ✅ 11. RENDER PRODUCT UI (UPDATED FOR IMAGES & COLORS)
 */
function renderProductUI() {
    const nameEl = document.getElementById("productName");
    const priceEl = document.getElementById("productPrice");
    const imgEl = document.getElementById("productImage");
    const thumbContainer = document.getElementById("thumbnailContainer");
    const colorWrapper = document.getElementById("productColorWrapper");
    
    if(nameEl) nameEl.innerText = currentProduct.name;
    if(priceEl) priceEl.innerText = "Rs. " + currentProduct.price;
    
    // مین امیج
    if(imgEl) imgEl.src = (currentProduct.images && currentProduct.images[0]) || 'assets/placeholder.png';

    // 📸 تھمب نیلز
    if (thumbContainer && currentProduct.images && Array.isArray(currentProduct.images)) {
        thumbContainer.innerHTML = "";
        currentProduct.images.forEach((imgUrl, index) => {
            const thumbImg = document.createElement("img");
            thumbImg.src = imgUrl;
            thumbImg.className = "thumb-img";
            thumbImg.style = "width:60px; height:60px; object-fit:cover; margin:5px; cursor:pointer; border:1px solid #ddd; border-radius:5px;";
            thumbImg.onclick = () => {
                if(imgEl) imgEl.src = imgUrl;
                document.querySelectorAll(".thumb-img").forEach(ti => ti.style.borderColor = "#ddd");
                thumbImg.style.borderColor = "#000";
            };
            thumbContainer.appendChild(thumbImg);
        });
    }

    // 🎨 رنگوں کو ڈسپلے کرنے کا لاجک
    if (colorWrapper) {
        colorWrapper.innerHTML = ""; 
        
        if (currentProduct.color) {
            const colors = Array.isArray(currentProduct.color) 
                ? currentProduct.color 
                : currentProduct.color.split(",").map(c => c.trim());

            colors.forEach((clr, index) => {
                const dot = document.createElement("div");
                dot.className = "color-dot";
                
                dot.style.width = "30px";
                dot.style.height = "30px";
                dot.style.borderRadius = "50%";
                dot.style.border = "2px solid #ddd";
                dot.style.cursor = "pointer";
                dot.style.backgroundColor = clr.toLowerCase();
                dot.style.display = "inline-block";
                dot.style.marginRight = "10px";
                dot.title = clr;
                
                dot.onclick = () => {
                    selectedColor = clr;
                    document.querySelectorAll('.color-dot').forEach(d => {
                        d.style.borderColor = '#ddd';
                        d.style.transform = 'scale(1)';
                    });
                    dot.style.borderColor = 'orange';
                    dot.style.transform = 'scale(1.2)';
                };

                if(index === 0) {
                    dot.style.borderColor = 'orange';
                    dot.style.transform = 'scale(1.2)';
                    selectedColor = clr;
                }
                colorWrapper.appendChild(dot);
            });
        } else {
            colorWrapper.innerHTML = "Standard Color";
            selectedColor = "Default";
        }
    }

    // سائز ہینڈلنگ
    const sizeDiv = document.getElementById("sizes");
    if (sizeDiv && currentProduct.sizes) {
        sizeDiv.innerHTML = "";
        currentProduct.sizes.forEach(size => {
            const btn = document.createElement("button");
            btn.innerText = size;
            btn.className = "size-btn";
            btn.onclick = () => {
                selectedSize = size;
                document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("active-selection"));
                btn.classList.add("active-selection");
                let finalPrice = (parseInt(size) > 40 && currentProduct.premium) ? currentProduct.premium : currentProduct.price;
                if(priceEl) priceEl.innerText = "Rs. " + finalPrice;
            };
            sizeDiv.appendChild(btn);
        });
    } else { selectedSize = "Standard"; }

    const addBtn = document.getElementById("addToCartBtn");
    const buyBtn = document.getElementById("buyNowBtn");
    const waBtn = document.getElementById("whatsappBtn");

    if (addBtn) addBtn.onclick = () => handleOrder('cart');
    if (buyBtn) buyBtn.onclick = () => handleOrder('buy');
    if (waBtn) waBtn.onclick = () => processOrder('whatsapp');
}

/**
 * ✅ 12. PROCESS ORDER FROM PRODUCT PAGE
 */
window.processOrder = function(method) {
    if (currentProduct.sizes && currentProduct.sizes.length > 0 && !selectedSize) {
        alert("⚠️ Please select a size first!");
        return;
    }
    handleOrder('buy');
};

/**
 * ✅ 13. LOAD RELATED PRODUCTS
 */
function loadRelatedProducts(category, currentId) {
    const relatedContainer = document.getElementById("relatedProducts") || document.getElementById("relatedProductsContainer");
    if (!relatedContainer) return;

    database.ref('products').orderByChild('category').equalTo(category).limitToFirst(6).once('value', (snapshot) => {
        const data = snapshot.val();
        relatedContainer.innerHTML = ""; 

        if (data) {
            let found = false;
            Object.values(data).forEach(p => {
                if (p.id !== currentId) {
                    found = true;
                    const img = (p.images && p.images[0]) ? p.images[0] : 'assets/placeholder.png';
                    relatedContainer.innerHTML += `
                        <div class="card">
                            <a href="product-268651681860.html?id=${p.id}">
                                <img src="${img}" alt="${p.name}" style="width:100%; height:150px; object-fit:cover;">
                                <h3>${p.name}</h3>
                                <p>Rs. ${p.price}</p>
                                <button class="cards-button">View</button>
                            </a>
                        </div>`;
                }
            });
            if(!found) relatedContainer.innerHTML = "<p>No other related products.</p>";
        } else {
            relatedContainer.innerHTML = "<p>No products found in this category.</p>";
        }
    });
}

/**
 * ✅ 14. HANDLE ORDERS & CART (UPDATED FOR COLOR)
 */
function handleOrder(type) {
    if (currentProduct.sizes && currentProduct.sizes.length > 0 && !selectedSize) {
        alert("⚠️ Please select a size first!"); return;
    }
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.push({
        id: currentProduct.id, 
        name: currentProduct.name,
        price: document.getElementById("productPrice").innerText,
        size: selectedSize, 
        color: selectedColor, 
        qty: 1,
        image: (currentProduct.images && currentProduct.images[0]) || 'assets/placeholder.png'
    });
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    if (type === 'buy') { window.location.href = "cart.html"; } 
    else { alert("✅ Added to Cart!"); }
}

/**
 * ✅ 15. FINAL ORDER PLACEMENT
 */
window.placeOrder = function(method) {
    const name = document.getElementById('custName')?.value.trim();
    const phone = document.getElementById('custPhone')?.value.trim();
    const address = document.getElementById('custAddress')?.value.trim();
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const totalAmount = document.getElementById('cartTotal')?.innerText || "0";
    const shippingAmount = document.getElementById('shippingDisplay')?.innerText || "150";
    
    const paymentEl = document.querySelector('input[name="paymentMethod"]:checked');
    const paymentMethod = paymentEl ? paymentEl.value : "COD";

    if (!name || !phone || !address || cart.length === 0) {
        alert("⚠️ Please fill all details!");
        return;
    }

    const orderId = "PD-" + Date.now();
    const orderData = {
        orderId: orderId,
        customerName: name,
        customerPhone: phone,
        customerAddress: address,
        items: cart,
        total: totalAmount,
        shipping: shippingAmount,
        paymentMethod: paymentMethod,
        method: method,
        status: "Pending",
        timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    window.database.ref('orders/' + orderId).set(orderData)
    .then(() => {
        if (method === 'whatsapp') {
            const itemSummary = cart.map(i => `- ${i.name} (${i.size}) Color: ${i.color} x${i.qty}`).join('\n');
            const msg = `*New Order: ${orderId}*\n\n*Name:* ${name}\n*Phone:* ${phone}\n*Address:* ${address}\n*Payment:* ${paymentMethod}\n\n*Items:*\n${itemSummary}\n\n*Total Bill:* Rs. ${totalAmount}`;
            window.open(`https://wa.me/+923246778474?text=${encodeURIComponent(msg)}`, '_blank');
        } else {
            alert("✅ Order Placed Successfully!");
        }
        localStorage.removeItem('cart');
        window.location.replace("index.html");
    })
    .catch((error) => alert("❌ Error: " + error.message));
};

/**
 * ✅ 16. AUTH & LOGIN HANDLING
 */
window.handleLogin = function(e) {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const pass = document.getElementById("loginPassword").value.trim();
    if(!email || !pass) { alert("براہ کرم ای میل اور پاس ورڈ درج کریں"); return; }
    firebase.auth().signInWithEmailAndPassword(email, pass)
    .then((userCredential) => {
        const adminEmail = "m-ayazahmed@hotmail.com";
        window.location.href = (userCredential.user.email === adminEmail) ? "admin.html" : "index.html";
    })
    .catch((error) => { alert("لاگ ان میں غلطی: " + error.message); });
};

/**
 * ✅ 17. ADMIN ORDER MANAGEMENT
 */
function loadAdminOrders() {
    const adminOrdersList = document.getElementById("adminOrdersList");
    if (!adminOrdersList) return;

    database.ref('orders').on('value', (snapshot) => {
        const data = snapshot.val();
        let html = `
            <table style="width:100%; border-collapse: collapse; margin-top: 20px; background: #fff; font-size: 14px;">
                <thead>
                    <tr style="background: #333; color: #fff; text-align: left;">
                        <th style="padding: 10px; border: 1px solid #ddd;">Order ID</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">Customer</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">Payment Method</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">Total Bill</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">Status</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">Actions</th>
                    </tr>
                </thead>
                <tbody>`;

        if (data) {
            Object.keys(data).reverse().forEach(key => {
                const order = data[key];
                const statusColor = order.status === "Completed" ? "green" : "orange";
                
                html += `
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;">${order.orderId}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">
                            <strong>${order.customerName}</strong><br>
                            <small>${order.customerPhone}</small><br>
                            <small style="color:#666;">${order.customerAddress}</small>
                        </td>
                        <td style="padding: 10px; border: 1px solid #ddd;">
                            <span style="background:#eee; padding:3px 8px; border-radius:4px; font-weight:bold;">
                                ${order.paymentMethod || 'COD'}
                            </span>
                        </td>
                        <td style="padding: 10px; border: 1px solid #ddd;">Rs. ${order.total}</td>
                        <td style="padding: 10px; border: 1px solid #ddd; color: ${statusColor}; font-weight: bold;">
                            ${order.status || 'Pending'}
                        </td>
                        <td style="padding: 10px; border: 1px solid #ddd;">
                            <div style="display:flex; gap:5px;">
                                <button onclick="markOrderCompleted('${key}')" style="background: green; color: white; border: none; padding: 5px 8px; cursor: pointer; border-radius: 3px;">Done</button>
                                <button onclick="deleteOrder('${key}')" style="background: red; color: white; border: none; padding: 5px 8px; cursor: pointer; border-radius: 3px;">Del</button>
                            </div>
                        </td>
                    </tr>`;
            });
        } else {
            html += `<tr><td colspan="6" style="text-align:center; padding:20px;">No orders found.</td></tr>`;
        }

        html += `</tbody></table>`;
        adminOrdersList.innerHTML = html;
    });
}

/**
 * ✅ 18. MARK ORDER COMPLETED
 */
window.markOrderCompleted = function(orderKey) {
    if (confirm("کیا آپ اس آرڈر کو مکمل کرنا چاہتے ہیں؟")) {
        window.database.ref('orders/' + orderKey).update({ status: "Completed" })
        .then(() => alert("✅ آرڈر مکمل ہو گیا!"))
        .catch(err => alert("❌ غلطی: " + err.message));
    }
};

/**
 * ✅ 19. DELETE ORDER
 */
window.deleteOrder = function(orderKey) {
    if (confirm("کیا آپ واقعی یہ آرڈر ڈیلیٹ کرنا چاہتے ہیں؟")) {
        window.database.ref('orders/' + orderKey).remove()
        .then(() => alert("🗑️ آرڈر ڈیلیٹ کر دیا گیا!"))
        .catch(err => alert("❌ غلطی: " + err.message));
    }
};

/**
 * ✅ 20. ADMIN SIDE AUTO-LOAD
 */
document.addEventListener("DOMContentLoaded", function() {
    const path = window.location.pathname;
    if (path.includes("admin.html") || path.includes("admin-orders.html")) {
        if (typeof loadAdminOrders === "function") { loadAdminOrders(); }
    }
});

initApp();

/**
 * ✅ SEARCH PRODUCTS
 */
window.searchProducts = function() {
    const input = document.getElementById('searchInput').value.toLowerCase();
    const container = document.getElementById("productList");
    toggleLoader(true, "productList");

    database.ref('products').once('value', (snapshot) => {
        const data = snapshot.val();
        if (!container || !data) return;

        container.innerHTML = "";
        let found = false;

        Object.values(data).forEach(p => {
            if (p.name.toLowerCase().includes(input) || p.category.toLowerCase().includes(input)) {
                found = true;
                const img = (p.images && p.images[0]) ? p.images[0] : 'assets/placeholder.png';
                container.innerHTML += `
                    <div class="card">
                        <a href="product-268651681860.html?id=${p.id}">
                            <img src="${img}" alt="${p.name}">
                            <h3>${p.name}</h3>
                            <p>Rs. ${p.price}</p>
                            <button class="cards-button">View Details</button>
                        </a>
                    </div>`;
            }
        });

        if (!found) {
            container.innerHTML = `<p style="text-align:center; width:100%; padding:20px;">کوئی پروڈکٹ نہیں ملی۔</p>`;
        }
    });
};

let sliderInterval;

function initMainSlider() {
    const sliderBox = document.getElementById('mainSlider');
    if (!sliderBox) return;

    window.database.ref('settings/mainSlider').on('value', (snapshot) => {
        const images = snapshot.val();
        if (!images || !Array.isArray(images)) return;

        sliderBox.innerHTML = "";
        images.forEach(url => {
            sliderBox.innerHTML += `<img src="${url}">`;
        });

        startAutoScroll(images.length);
    });
}

function startAutoScroll(totalImages) {
    if (sliderInterval) clearInterval(sliderInterval);
    
    const sliderBox = document.getElementById('mainSlider');
    let currentIndex = 0;

    sliderInterval = setInterval(() => {
        currentIndex++;
        if (currentIndex >= totalImages) {
            currentIndex = 0;
        }
        sliderBox.style.transform = `translateX(-${currentIndex * 100}%)`;
    }, 4000);
}

initMainSlider();