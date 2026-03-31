const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs"); // We need this to encrypt the new password
const User = require("./models/User");

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ Connected to Database...");
        resetUserPassword();
    })
    .catch((err) => console.log("❌ DB Error:", err));

const resetUserPassword = async () => {
    try {
        // 👇 1. ENTER YOUR EMAIL HERE
        const myEmail = "suyashrawat05@gmail.com";

        // 👇 2. ENTER YOUR NEW PASSWORD HERE
        const newPassword = "newpassword123";

        // Find the user
        const user = await User.findOne({ email: myEmail });

        if (!user) {
            console.log(`❌ User with email ${myEmail} not found!`);
            process.exit();
        }

        // Encrypt the new password (CRITICAL STEP)
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update and Save
        user.password = hashedPassword;
        await user.save();

        console.log(`🎉 SUCCESS! Password for '${user.username}' has been changed.`);
        console.log(`👉 You can now login with: ${newPassword}`);

        process.exit();
    } catch (error) {
        console.log(error);
        process.exit();
    }
};