// ==============================
// ✅ 1. INITIALIZATION & FIREBASE
// ==============================
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let dynamicFreeLimit = 2000; // ڈیفالٹ لمٹ

// فائر بیس سے لائیو فری شپنگ لمٹ حاصل کرنا
if (typeof database !== 'undefined') {
    database.ref('settings/shipping/freeLimit').on('value', (snapshot) => {
        if (snapshot.exists()) {
            dynamicFreeLimit = snapshot.val();
            if (document.getElementById("cartItems") || document.getElementById("orderItems")) {
                renderCartLogic(); // ڈیٹا ملتے ہی پیج ری فریش کریں
            }
        }
    });
}

function cleanPrice(priceString) {
    if (typeof priceString === 'number') return priceString;
    if (!priceString) return 0;
    return parseInt(priceString.replace(/[^\d]/g, '')) || 0;
}

function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    let count = document.getElementById("cartCount");
    if (count) count.innerText = cart.length;
}
updateCartCount();

// ==============================
// ✅ 2. SHARED RENDER LOGIC
// ==============================
function renderCartLogic() {
    if (document.getElementById("cartItems")) renderCartPage();
    if (document.getElementById("orderItems")) renderCheckoutPage();
}

// ==============================
// ✅ 3. CART PAGE LOGIC
// ==============================
function renderCartPage() {
    let cartItemsDiv = document.getElementById("cartItems");
    let totalSpan = document.getElementById("cartTotal");
    let subtotalSpan = document.getElementById("cartSubtotal");
    let shippingDisplay = document.getElementById("shippingDisplay");
    let deliveryRadios = document.getElementsByName("delivery");

    let deliveryType = localStorage.getItem("deliveryType") || "normal";
    cartItemsDiv.innerHTML = "";
    let subtotal = 0;

    if (cart.length === 0) {
        cartItemsDiv.innerHTML = "<p style='text-align:center; padding:20px;'>Your cart is empty!</p>";
        if (totalSpan) totalSpan.innerText = "0";
        return;
    }

    cart.forEach((item, index) => {
        let itemPrice = cleanPrice(item.price);
        let itemQty = item.qty || 1;
        subtotal += itemPrice * itemQty;

        cartItemsDiv.innerHTML += `
            <div class="cart-item">
                <img src="${item.image}" style="width:80px; border-radius:8px;">
                <div>
                    <h4>${item.name}</h4>
                    <p>Size: ${item.size || 'N/A'}</p>
                    <p>Price: Rs. ${itemPrice}</p>
                    <div style="margin-top:5px;">
                        Qty: <input type="number" value="${itemQty}" min="1" 
                             onchange="updateQty(${index}, this.value)" style="width:45px;">
                        <button onclick="removeItem(${index})" style="background:red; color:white; border:none; padding:3px 8px; cursor:pointer; margin-left:10px; border-radius:4px;">❌</button>
                    </div>
                </div>
            </div>`;
    });

    // شپنگ کا حساب
    let deliveryCharges = (deliveryType === "fast") ? 300 : 150;
    let shippingText = "Rs. " + deliveryCharges;

    if (subtotal >= dynamicFreeLimit) {
        deliveryCharges = 0;
        shippingText = "<span style='color:green; font-weight:bold;'>FREE Delivery</span>";
    }

    if (subtotalSpan) subtotalSpan.innerText = "Rs. " + subtotal;
    if (shippingDisplay) shippingDisplay.innerHTML = shippingText;
    if (totalSpan) totalSpan.innerText = subtotal + deliveryCharges;
}

// Global functions for buttons
window.updateQty = function(index, qty) {
    if (qty < 1) return;
    cart[index].qty = parseInt(qty);
    saveCart();
    renderCartPage();
};

window.removeItem = function(index) {
    cart.splice(index, 1);
    saveCart();
    renderCartPage();
};

// Delivery radio triggers
document.getElementsByName("delivery").forEach(radio => {
    radio.onchange = function() {
        localStorage.setItem("deliveryType", this.value);
        renderCartPage();
    };
});

// ==============================
// ✅ 4. CHECKOUT PAGE LOGIC
// ==============================
function renderCheckoutPage() {
    let orderDiv = document.getElementById("orderItems");
    let subtotalSpan = document.getElementById("cartSubtotal");
    let shippingDisplay = document.getElementById("shippingDisplay");
    let finalTotalSpan = document.getElementById("finalTotal");

    let deliveryType = localStorage.getItem("deliveryType") || "normal";
    let subtotal = 0;

    orderDiv.innerHTML = "";
    cart.forEach(item => {
        let itemPrice = cleanPrice(item.price);
        let itemQty = item.qty || 1;
        let itemTotal = itemPrice * itemQty;
        subtotal += itemTotal;
        orderDiv.innerHTML += `<p>• ${item.name} (${item.size || 'N/A'}) x${itemQty} = <b>Rs. ${itemTotal}</b></p>`;
    });

    let deliveryCharges = (deliveryType === "fast") ? 300 : 150;
    let shippingStatusText = "Rs. " + deliveryCharges;

    if (subtotal >= dynamicFreeLimit) {
        deliveryCharges = 0;
        shippingStatusText = "FREE";
    }

    if (subtotalSpan) subtotalSpan.innerText = "Rs. " + subtotal;
    if (shippingDisplay) shippingDisplay.innerText = shippingStatusText;
    if (finalTotalSpan) finalTotalSpan.innerText = subtotal + deliveryCharges;

    // Place Order Button logic inside render for context
    const placeOrderBtn = document.getElementById("placeOrderBtn");
    if (placeOrderBtn) {
        placeOrderBtn.onclick = function() {
            let name = document.getElementById("customerName")?.value || document.getElementById("fullName")?.value;
            let phone = document.getElementById("customerPhone")?.value || document.getElementById("phoneNumber")?.value;
            let address = document.getElementById("customerAddress")?.value || document.getElementById("fullAddress")?.value;

            if (!name || !phone || !address) {
                alert("Please fill in all delivery details!");
                return;
            }

            let message = `*📦 NEW ORDER - Love2Cart*%0A%0A`;
            message += `*Customer Info:*%0A👤 Name: ${name}%0A📞 Phone: ${phone}%0A🏠 Address: ${address}%0A%0A`;
            message += `*Items:*%0A`;
            cart.forEach(item => {
                message += `- ${item.name} (${item.size || 'N/A'}) x${item.qty || 1}%0A`;
            });

            message += `%0A🚚 *Delivery:* ${deliveryCharges === 0 ? 'FREE' : 'Rs. ' + deliveryCharges}%0A`;
            message += `💰 *Grand Total: Rs. ${subtotal + deliveryCharges}*%0A`;

            window.open(`https://wa.me/923246778474?text=${message}`, "_blank");
            localStorage.removeItem("cart");
            window.location.href = "index.html";
        };
    }
}

// Initial Run
document.addEventListener("DOMContentLoaded", renderCartLogic);