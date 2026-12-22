# Banana Sub — Chrome extension

## Install locally
1. Open Chrome and visit `chrome://extensions`.
2. Turn on Developer mode.
3. Choose **Load unpacked** and select this `extension` folder.
4. Open the extension settings and enter your deployed Banana Sub URL.

## Use
Open a supported provider website, click the extension and choose **Add subscription**. The extension opens Banana Sub and pre-fills the provider name. Review the amount, billing cycle and payment date before saving.

## Cost per use (optional)
Click **Count my visits** and accept the permission for the listed services. Use **Send visits to the app** to open the app, review the counts and save them. TV and mobile apps are not seen.

## Privacy and limitations
- Uses Manifest V3 with `activeTab` and `storage`. Access to provider sites is optional and requested only for visit counting.
- Without that permission nothing is counted. With it, only the service name, the day and a number of visits are kept, for 40 days, in this browser.
- Turning counting off deletes the counts.
- It does not read page content or capture payment credentials.
- This is not a published Chrome Web Store extension. It must be loaded locally or submitted separately for review.
- The extension does not determine the price or detect trial conversion automatically.
