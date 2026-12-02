const Cart = require("../../models/cart.model");
const Product = require("../../models/product.model");

const productHelper = require("../../helpers/product");

// [GET] /cart
module.exports.index = async (req, res) => {
    const cartId = req.cookies.cartId;

    const cart = (cartId && await Cart.findOne({ _id: cartId })) || { products: [] };

    const products = [];
    for (const item of cart.products) {
        const productInfo = await Product.findOne({
            _id: item.product_id,
        });

        // Bỏ qua sản phẩm đã bị xoá khỏi hệ thống
        if (!productInfo) continue;

        productInfo.priceNew = productHelper.priceNewProduct(productInfo);

        item.productInfo = productInfo;
        item.totalPrice = item.quantity * productInfo.priceNew;
        products.push(item);
    }

    cart.products = products;
    cart.totalPrice = products.reduce((sum, item) => sum + item.totalPrice, 0);

    res.render("client/pages/cart/index", {
        pageTitle: "Giỏ hàng",
        cartDetail: cart,
    });
}

// [Post] /cart/add/:productId
module.exports.addPost = async (req, res) => {
    const cartId = req.cookies.cartId;
    const productId = req.params.productId;
    const quantity = parseInt(req.body.quantity);

    const cart = await Cart.findOne({
        _id: cartId,
    });

    const existProductInCart = cart.products.find(item => item.product_id == productId);

    if (existProductInCart) {
        const newQuantity = quantity + existProductInCart.quantity;
        await Cart.updateOne({
            _id: cartId,
            'products.product_id': productId,
        }, {
            'products.$.quantity': newQuantity,
        });
    } else {
        const objectCart = {
            product_id: productId,
            quantity: quantity,
        }

        await Cart.updateOne({
            _id: cartId,
        }, {
            $push: {
                products: objectCart
            },
        });
    }


    req.flash("success", "Đã thêm sản phẩm vào giỏ hàng");

    res.redirect("back");
}

// [DELETE] /cart/delete/:productId
module.exports.delete = async (req, res) => {
    const productId = req.params.productId;
    const cartId = req.cookies.cartId;

    await Cart.updateOne({
        _id: cartId,
    }, {
        "$pull": {
            products: {
                "product_id": productId
            }
        }
    });

    req.flash("success", "Đã xóa sản phẩm khỏi giỏ hàng");

    res.redirect("back");
}

// [GET] /cart/update/:productId/:quantity
module.exports.update = async (req, res) => {
    const productId = req.params.productId;
    const cartId = req.cookies.cartId;
    const quantity = req.params.quantity;

    await Cart.updateOne({
        _id: cartId,
        'products.product_id': productId,
    }, {
        'products.$.quantity': quantity,
    });
    res.redirect("back");
}