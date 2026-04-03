var express = require("express");
var router = express.Router();
let { checkLogin } = require('../utils/authHandler');
let { uploadImage } = require('../utils/upload');
let messageController = require("../controllers/messages");
let messageModel = require("../schemas/messages");

// GET / - Lấy message cuối cùng của mỗi conversation
router.get("/", checkLogin, async function (req, res, next) {
    try {
        let userId = req.user._id;
        let lastMessages = await messageController.GetLastMessages(userId);
        
        if (lastMessages) {
            res.send(lastMessages);
        } else {
            res.status(400).send({ message: "Lỗi khi lấy dữ liệu" });
        }
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// GET /:userID - Lấy toàn bộ message giữa user hiện tại và userID
router.get("/:userID", checkLogin, async function (req, res, next) {
    try {
        let userId = req.user._id;
        let otherUserId = req.params.userID;
        
        let messages = await messageController.GetConversation(userId, otherUserId);
        
        if (messages) {
            res.send(messages);
        } else {
            res.status(400).send({ message: "Lỗi khi lấy dữ liệu" });
        }
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST / - Gửi message (có file hoặc text)
router.post("/", checkLogin, uploadImage.single('file'), async function (req, res, next) {
    try {
        let from = req.user._id;
        let to = req.body.to;
        let messageType;
        let messageText;

        // Kiểm tra nếu có file upload
        if (req.file) {
            messageType = "file";
            messageText = req.file.path; // Đường dẫn file
        } else {
            messageType = "text";
            messageText = req.body.text;
        }

        // Validate
        if (!to) {
            return res.status(400).send({ message: "To user is required" });
        }

        if (!messageText) {
            return res.status(400).send({ message: "Message content is required" });
        }

        // Tạo message mới
        let newMessage = messageController.CreateMessage(from, to, messageType, messageText);
        await newMessage.save();

        // Populate thông tin
        let saved = await messageModel
            .findById(newMessage._id)
            .populate({
                path: 'from',
                select: 'username fullName avatarUrl'
            })
            .populate({
                path: 'to',
                select: 'username fullName avatarUrl'
            });

        res.send(saved);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
