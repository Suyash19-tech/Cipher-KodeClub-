const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("./models/User");

dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
    // REPLACE 'suyashrawat05@gmail.com' WITH YOUR EMAIL
    const email = "suyashrawat05@gmail.com";

    const user = await User.findOneAndUpdate(
        { email: email },
        { isAdmin: true },
        { new: true }
    );

    if (user) {
        console.log(`✅ Success! ${user.username} is now an ADMIN.`);
    } else {
        console.log("❌ User not found. Check the email.");
    }
    process.exit();
});