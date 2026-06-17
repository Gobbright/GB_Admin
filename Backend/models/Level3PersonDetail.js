const mongoose = require("mongoose");
const personDetailSchema = require("./personDetailSchema");

module.exports = mongoose.model("Level3PersonDetail", personDetailSchema);
