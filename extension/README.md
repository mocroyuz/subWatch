# Banana Sub — Chrome extension

## Install locally
1. Open Chrome and visit `chrome://extensions`.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select this `extension` folder.
4. Open the extension settings and enter your deployed Banana Sub URL.

## Use
Open a supported provider website, click the extension and choose **Add subscription**. The extension opens Banana Sub and pre-fills the provider name. Review the amount, billing cycle and payment date before saving.

## Privacy and limitations
- Uses Manifest V3 and only requests `activeTab` and `storage`.
- Does not run background page scripts, collect browsing history, read page content or capture payment credentials.
- It identifies a service by the current tab's hostname after the user clicks the extension.
- This is not a published Chrome Web Store extension. It must be loaded locally or submitted separately for review.
- The extension does not determine the price or detect trial conversion automatically.
