let messageModel = require('../schemas/messages');
let userModel = require('../schemas/users');
let mongoose = require('mongoose');

module.exports = {
    CreateMessage: function (from, to, messageType, messageText) {
        return new messageModel({
            from: from,
            to: to,
            messageContent: {
                type: messageType,
                text: messageText
            }
        });
    },
    
    GetConversation: async function (userId, otherUserId) {
        try {
            let messages = await messageModel
                .find({
                    $or: [
                        { from: userId, to: otherUserId },
                        { from: otherUserId, to: userId }
                    ],
                    isDeleted: false
                })
                .populate({
                    path: 'from',
                    select: 'username fullName avatarUrl'
                })
                .populate({
                    path: 'to',
                    select: 'username fullName avatarUrl'
                })
                .sort({ createdAt: 1 });
            return messages;
        } catch (error) {
            return false;
        }
    },

    GetLastMessages: async function (userId) {
        try {
            let userObjectId = new mongoose.Types.ObjectId(userId);
            let messages = await messageModel.aggregate([
                {
                    $match: {
                        $or: [
                            { from: userObjectId },
                            { to: userObjectId }
                        ],
                        isDeleted: false
                    }
                },
                {
                    $group: {
                        _id: {
                            $cond: [
                                { $eq: ["$from", userObjectId] },
                                "$to",
                                "$from"
                            ]
                        },
                        lastMessage: { $last: "$$ROOT" }
                    }
                },
                {
                    $replaceRoot: { newRoot: "$lastMessage" }
                },
                {
                    $lookup: {
                        from: "users",
                        localField: "from",
                        foreignField: "_id",
                        as: "from"
                    }
                },
                {
                    $lookup: {
                        from: "users",
                        localField: "to",
                        foreignField: "_id",
                        as: "to"
                    }
                },
                {
                    $unwind: "$from"
                },
                {
                    $unwind: "$to"
                },
                {
                    $sort: { createdAt: -1 }
                }
            ]);
            return messages;
        } catch (error) {
            console.log(error);
            return false;
        }
    }
};
