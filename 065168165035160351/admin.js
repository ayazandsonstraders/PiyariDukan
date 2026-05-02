// ✅ 1. Firebase Configuration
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

// Firebase Initialize
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Global Objects for accessibility
window.database = firebase.database();
window.storage = firebase.storage();
const database = firebase.database();
const auth = firebase.auth();
const storage = firebase.storage();

// ✅ 2. AUTH GUARD (ایڈمن پروٹیکشن)
auth.onAuthStateChanged((user) => {
    const adminEmail = "m-ayazahmed@hotmail.com"; 

    if (user) {
        if (user.email.toLowerCase() === adminEmail.toLowerCase()) {
            console.log("✅ Welcome Admin!");
            if (window.location.pathname.includes("login.html")) {
                window.location.href = "admin.html";
            }
        } else {
            alert("رسائی ممنوع ہے! صرف ایڈمن لاگ ان کر سکتا ہے۔");
            auth.signOut().then(() => { window.location.href = "login.html"; });
        }
    } else {
        if (!window.location.pathname.includes("login.html")) {
            window.location.href = "login.html";
        }
    }
});

// ✅ لاگ آؤٹ فنکشن
window.logoutAdmin = function() {
    firebase.auth().signOut().then(() => {
        alert("آپ کامیابی سے لاگ آؤٹ ہو گئے ہیں!");
        window.location.href = "index.html";
    }).catch((error) => {
        console.error("Logout Error:", error);
    });
};

// ==========================================
// ✅ 3. SHIPPING SETTINGS
// ==========================================
if (document.getElementById("freeShippingLimitInput")) {
    const shippingInput = document.getElementById("freeShippingLimitInput");

    database.ref('settings/shipping/freeLimit').on('value', (snapshot) => {
        const limit = snapshot.val();
        if (limit !== null) {
            shippingInput.value = limit;
        }
    });

    window.saveShippingSettings = function() {
        const limitValue = shippingInput.value;
        if (limitValue === "" || limitValue < 0) {
            alert("براہ کرم درست رقم درج کریں!");
            return;
        }

        database.ref('settings/shipping').set({
            freeLimit: parseInt(limitValue)
        })
        .then(() => alert("✅ شپنگ سیٹنگز اپ ڈیٹ کر دی گئی ہیں!"))
        .catch(err => alert("❌ خرابی: " + err.message));
    };
}

// ==========================================
// ✅ 4. ADMIN DASHBOARD (LIST PRODUCTS)
// ==========================================
if (document.getElementById("adminProductList")) {
    const list = document.getElementById("adminProductList");

    database.ref('products').on('value', (snapshot) => {
        const data = snapshot.val();
        list.innerHTML = "";

        if (data) {
            Object.keys(data).forEach(key => {
                const p = data[key];
                list.innerHTML += `
                <tr>
                    <td>${p.id || 'N/A'}</td>
                    <td><img src="${p.images ? p.images[0] : 'placeholder.jpg'}" width="50" height="50" style="border-radius:5px; object-fit:cover;"></td>
                    <td>${p.name}</td>
                    <td>Rs. ${p.price}</td>
                    <td>${p.category}</td>
                    <td>
                        <button onclick="editProduct('${key}')" style="background:#2196F3; color:white; border:none; padding:8px 12px; cursor:pointer; border-radius:4px; margin-bottom:5px;">✏ Edit</button>
                        <button onclick="deleteProduct('${key}')" style="background:#ff4d4d; color:white; border:none; padding:8px 12px; cursor:pointer; border-radius:4px;">❌ Delete</button>
                    </td>
                </tr>
                `;
            });
        } else {
            list.innerHTML = "<tr><td colspan='6' style='text-align:center;'>کوئی پروڈکٹ نہیں ملی۔</td></tr>";
        }
    });

    window.deleteProduct = function(firebaseId) {
        if (confirm("کیا آپ واقعی اس پروڈکٹ کو حذف کرنا چاہتے ہیں؟")) {
            database.ref('products/' + firebaseId).remove()
                .then(() => alert("پروڈکٹ حذف کر دی گئی!"))
                .catch(err => alert("خرابی: " + err.message));
        }
    };

    window.editProduct = function(firebaseId) {
        window.location.href = `edit-product.html?id=${firebaseId}`;
    };
}

// ==========================================
// ✅ 5. ADD PRODUCT FORM (FIXED FOR STORAGE)
// ==========================================
if (document.getElementById("addProductForm")) {
    document.getElementById("addProductForm").onsubmit = async function(e) {
        e.preventDefault();
        console.log("Submit button clicked!"); // چیک کرنے کے لیے کہ بٹن کام کر رہا ہے

        const submitBtn = e.target.querySelector('button[type="submit"]');
        const fileInput = document.getElementById("productImagesFile");
        const progressDiv = document.getElementById("uploadProgress");
        const categoryElement = document.getElementById("productCategory");
        
        if (!categoryElement) {
            alert("Error: productCategory field not found in HTML!");
            return;
        }

        const category = categoryElement.value.trim();
        
        if (!fileInput || fileInput.files.length === 0) {
            alert("براہ کرم کم از کم ایک تصویر منتخب کریں!");
            return;
        }

        const customId = "L2C-" + Math.floor(1000 + Math.random() * 9000); 
        const uploadedUrls = [];
        submitBtn.disabled = true;
        if(progressDiv) progressDiv.innerHTML = "پروسیسنگ شروع ہو رہی ہے...";

        try {
            for (let i = 0; i < fileInput.files.length; i++) {
                const file = fileInput.files[i];
                const safeCategory = category.replace(/\s+/g, '_');
                const fileName = `products/${safeCategory}/${Date.now()}_${file.name}`;
                
                console.log("Uploading file:", fileName);

                const storageRef = storage.ref().child(fileName);
                const uploadTask = storageRef.put(file, { contentType: file.type });

                await new Promise((resolve, reject) => {
                    uploadTask.on('state_changed', 
                        (snapshot) => {
                            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                            if(progressDiv) progressDiv.innerHTML = `اپ لوڈنگ: ${Math.round(progress)}% (${i+1}/${fileInput.files.length})`;
                        }, 
                        (error) => {
                            console.error("Storage Error:", error);
                            reject(error);
                        }, 
                        async () => {
                            const url = await uploadTask.snapshot.ref.getDownloadURL();
                            uploadedUrls.push(url);
                            resolve();
                        }
                    );
                });
            }

            console.log("All images uploaded. Saving to database...");

            const newProduct = {
                id: customId, 
                name: document.getElementById("productName").value,
                price: parseInt(document.getElementById("productPrice").value) || 0,
                premium: parseInt(document.getElementById("productPremium").value) || 0,
                category: category,
                color: document.getElementById("productColor").value || "N/A",
                sizes: document.getElementById("productSizes").value.split(",").map(s => s.trim()),
                images: uploadedUrls,
                timestamp: Date.now()
            };

            await database.ref('products').push(newProduct);
            console.log("Product saved successfully!");
            alert("✅ پروڈکٹ کامیابی سے شامل ہو گئی!");
            window.location.reload(); // پیج ری فریش کریں تاکہ لسٹ اپ ڈیٹ ہو جائے

        } catch (err) {
            console.error("Final Catch Error:", err);
            alert("❌ خرابی: " + err.message);
        } finally {
            submitBtn.disabled = false;
        }
    };
}

// ==========================================
// ✅ 6. EDIT PRODUCT PAGE LOGIC (RE-FIXED)
// ==========================================
if (document.getElementById("editProductForm")) {
    const params = new URLSearchParams(window.location.search);
    const firebaseId = params.get("id");
    let currentProductImages = []; 

    console.log("Product ID from URL:", firebaseId); // چیک کرنے کے لیے

    if (firebaseId) {
        // ڈیٹا لوڈ کرنے کا سب سے محفوظ طریقہ
        firebase.database().ref('products/' + firebaseId).once('value')
        .then((snapshot) => {
            const product = snapshot.val();
            console.log("Fetched Product Data:", product); // اگر ڈیٹا آئے گا تو کنسول میں نظر آئے گا

            if (product) {
                // فیلڈز کو ڈیٹا سے بھرنا
                document.getElementById("editName").value = product.name || "";
                document.getElementById("editPrice").value = product.price || "";
                document.getElementById("editPremium").value = product.premium || 0;
                document.getElementById("editColor").value = product.color || "";
                document.getElementById("editCategory").value = product.category || "";
                
                if (product.sizes) {
                    document.getElementById("editSizes").value = Array.isArray(product.sizes) ? product.sizes.join(", ") : product.sizes;
                }
                
                // تصاویر کی لسٹ
                currentProductImages = product.images || [];
                renderEditImages(); 
                updateUrlTextArea();
            } else {
                console.error("No product found with this ID.");
                alert("پروڈکٹ کا ڈیٹا نہیں مل سکا!");
            }
        }).catch((error) => {
            console.error("Firebase Fetch Error:", error);
            alert("ڈیٹا لوڈ کرنے میں خرابی: " + error.message);
        });
    } else {
        alert("URL میں پروڈکٹ آئی ڈی موجود نہیں ہے!");
    }

    // تصاویر دکھانے کا فنکشن
    function renderEditImages() {
        const container = document.getElementById("imgPreviewContainer");
        if(!container) return;
        container.innerHTML = "";
        
        if(currentProductImages.length === 0) {
            container.innerHTML = "<p style='color:#999;'>کوئی تصویر موجود نہیں</p>";
            return;
        }

        currentProductImages.forEach((url, index) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'preview-wrapper';
            wrapper.style = "position:relative; width:100px; height:100px; display:inline-block; margin:5px;";
            wrapper.innerHTML = `
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:5px; border:1px solid #ddd;">
                <button type="button" class="delete-img-btn" onclick="removeImageFromEdit(${index})" 
                    style="position:absolute; top:-5px; right:-5px; background:red; color:white; border:none; border-radius:50%; width:22px; height:22px; cursor:pointer; font-weight:bold;">×</button>
            `;
            container.appendChild(wrapper);
        });
    }

    window.removeImageFromEdit = function(index) {
        if(confirm("کیا آپ یہ تصویر ہٹانا چاہتے ہیں؟")) {
            currentProductImages.splice(index, 1);
            renderEditImages();
            updateUrlTextArea();
        }
    };

    function updateUrlTextArea() {
        const textArea = document.getElementById("editImages");
        if(textArea) textArea.value = currentProductImages.join("\n");
    }

    // اپ ڈیٹ (Save) کرنے کا لاجک
    document.getElementById("editProductForm").onsubmit = async function(e) {
        e.preventDefault();
        const submitBtn = document.getElementById("saveBtn");
        const fileInput = document.getElementById("editImageFiles");
        const statusText = document.getElementById("uploadStatus");

        submitBtn.disabled = true;
        if(statusText) statusText.innerText = "⏳ اپ ڈیٹ ہو رہا ہے...";

        try {
            // نئی تصاویر اپ لوڈ کرنا
            if (fileInput && fileInput.files.length > 0) {
                for (let i = 0; i < fileInput.files.length; i++) {
                    const file = fileInput.files[i];
                    const fileName = `products/updated/${Date.now()}_${file.name}`;
                    const storageRef = firebase.storage().ref().child(fileName);
                    
                    const uploadTask = await storageRef.put(file);
                    const url = await uploadTask.ref.getDownloadURL();
                    currentProductImages.push(url);
                }
            }

            const updatedData = {
                name: document.getElementById("editName").value,
                price: parseInt(document.getElementById("editPrice").value) || 0,
                premium: parseInt(document.getElementById("editPremium").value) || 0,
                color: document.getElementById("editColor").value,
                category: document.getElementById("editCategory").value,
                sizes: document.getElementById("editSizes").value.split(",").map(s => s.trim()).filter(s => s !== ""),
                images: currentProductImages
            };

            await firebase.database().ref('products/' + firebaseId).update(updatedData);
            alert("✅ پروڈکٹ کامیابی سے اپ ڈیٹ ہو گئی!");
            window.location.href = "admin-products.html";

        } catch (err) {
            alert("❌ خرابی: " + err.message);
        } finally {
            submitBtn.disabled = false;
        }
    };
}

// ==========================================
// ✅ 7. ORDERS LOGIC
// ==========================================
if (document.getElementById('orderList')) {
    database.ref('orders').on('value', (snapshot) => {
        const orders = snapshot.val();
        const orderTable = document.getElementById('orderList');
        orderTable.innerHTML = "";

        if (orders) {
            Object.keys(orders).forEach(id => {
                const order = orders[id];
                const date = order.timestamp ? new Date(order.timestamp).toLocaleDateString() : "N/A";
                orderTable.innerHTML += `
                    <tr>
                        <td>${date}</td>
                        <td>${order.customerName}</td>
                        <td>Rs. ${order.total}</td>
                        <td>${order.method}</td>
                        <td><button onclick="viewOrderDetails('${id}')" style="background:#4CAF50; color:white; border:none; padding:5px 10px; cursor:pointer; border-radius:3px;">View Details</button></td>
                    </tr>
                `;
            });
        }
    });
}

window.viewOrderDetails = function(orderId) {
    const detailWindow = window.open("", "Order Details", "width=600,height=700");
    database.ref('orders/' + orderId).once('value').then((snapshot) => {
        const order = snapshot.val();
        if (!order) return;
        let itemsHtml = order.items ? order.items.map(item => `<li>${item.name} - Qty: ${item.qty} - Rs. ${item.price}</li>`).join("") : "کوئی چیز نہیں ملی";
        detailWindow.document.write(`
            <div style="font-family: sans-serif; padding: 20px; direction: rtl; text-align: right;">
                <h2>آرڈر کی تفصیلات</h2>
                <hr><p><b>نام:</b> ${order.customerName}</p><p><b>فون:</b> ${order.customerPhone}</p><p><b>پتہ:</b> ${order.customerAddress}</p><p><b>ٹوٹل بل:</b> Rs. ${order.total}</p><p><b>پیمنٹ میتھڈ:</b> ${order.method}</p>
                <h3>اشیاء:</h3><ul>${itemsHtml}</ul><hr><button onclick="window.print()">پرنٹ نکالیں</button>
            </div>
        `);
    });
};

// ==========================================
// ✅ 8. BANNER UPLOAD LOGIC
// ==========================================
window.uploadBanners = async function() {
    const fileInput = document.getElementById('bannerFiles');
    const files = fileInput.files;
    const progressText = document.getElementById('uploadProgress');
    const uploadBtn = document.querySelector("button[onclick='uploadBanners()']");
    
    if (!storage) {
        alert("فائر بیس اسٹوریج لوڈ نہیں ہوا۔ براہ کرم پیج ری فریش کریں۔");
        return;
    }

    if (files.length === 0) return alert("براہ کرم PC سے تصویر منتخب کریں!");

    try {
        if (uploadBtn) uploadBtn.disabled = true;
        
        const uploadedUrls = [];
        progressText.innerText = "اپ لوڈنگ شروع ہو رہی ہے...";

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const fileName = `assets/banners/${Date.now()}_${file.name}`;
            const fileRef = storage.ref().child(fileName);
            const uploadTask = fileRef.put(file, { contentType: file.type });

            await new Promise((resolve, reject) => {
                uploadTask.on('state_changed', 
                    (snapshot) => {
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        progressText.innerHTML = `
                            <div style="width: 100%; background: #eee; border-radius: 5px; margin-top: 10px;">
                                <div style="width: ${progress}%; background: #4CAF50; height: 20px; border-radius: 5px; text-align: center; color: white; font-size: 12px;">
                                    ${Math.round(progress)}%
                                </div>
                            </div>
                            <p style="text-align:center;">تصویر ${i+1} اپ لوڈ ہو رہی ہے (Assets)...</p>`;
                    }, 
                    (error) => {
                        console.error("Upload Error:", error);
                        reject(error);
                    }, 
                    async () => {
                        const url = await uploadTask.snapshot.ref.getDownloadURL();
                        uploadedUrls.push(url);
                        resolve();
                    }
                );
            });
        }

        const currentBannersSnap = await database.ref('settings/mainSlider').once('value');
        const oldBanners = currentBannersSnap.val() || [];
        const combinedBanners = [...oldBanners, ...uploadedUrls];

        await database.ref('settings/mainSlider').set(combinedBanners);
        
        progressText.innerHTML = "<span style='color:green; font-weight:bold;'>✅ تمام تصاویر محفوظ ہو گئیں!</span>";
        alert("✅ بینرز کامیابی سے اپ لوڈ ہو گئے!");
        location.reload();

    } catch (error) {
        console.error("Final Error:", error);
        progressText.innerHTML = "<span style='color:red;'>❌ اپ لوڈ فیل ہو گیا!</span>";
        alert("❌ خرابی: " + error.message);
    } finally {
        if (uploadBtn) uploadBtn.disabled = false;
    }
};