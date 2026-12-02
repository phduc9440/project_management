const mongoose = require("mongoose");
const Cart = require("../../models/cart.model");

const createCart = async (req, res) => {
    const cart = new Cart();
    await cart.save();

    const expiresTime = 1000 * 60 * 60 * 24 * 365;

    res.cookie("cartId", cart.id, {
        expires: new Date(Date.now() + expiresTime),
    });

    // Cho các controller phía sau dùng được ngay trong request này
    req.cookies.cartId = cart.id;
    return cart;
};

module.exports.cartId = async (req, res, next) => {
    try {
        const cartId = req.cookies.cartId;

        let cart = null;
        if (cartId && mongoose.Types.ObjectId.isValid(cartId)) {
            cart = await Cart.findOne({ _id: cartId });
        }

        // Cookie thiếu, sai định dạng hoặc giỏ hàng đã bị xoá -> tạo giỏ mới
        if (!cart) {
            cart = await createCart(req, res);
        }

        cart.totalQuantity = (cart.products || []).reduce((sum, item) => sum + item.quantity, 0);
        res.locals.miniCart = cart;
        next();
    } catch (error) {
        next(error);
    }
}
