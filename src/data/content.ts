import type { InfoContent } from '../pages/info/InfoPage'

export const aboutContent: InfoContent = {
  title: 'About SubWatch',
  intro:
    'SubWatch helps people keep track of the subscriptions they pay for, notice when prices change and find cheaper options.',
  sections: [
    {
      heading: 'Why we are building it',
      body: 'Recurring payments are easy to start and easy to forget. Prices rise quietly and renewals arrive unnoticed. SubWatch puts everything in one place so you can decide what is worth keeping.',
    },
    {
      heading: 'Where the product is today',
      body: 'SubWatch is in early development. The screens you see use sample data and no real accounts, payments or bank connections are involved yet.',
    },
  ],
}

export const privacyContent: InfoContent = {
  title: 'Privacy Policy',
  intro: 'This is a placeholder page. A full privacy policy will be published before SubWatch handles real user data.',
  sections: [
    {
      heading: 'Current prototype',
      body: 'In this prototype, the details you enter stay in your browser. Nothing is sent to a server, and no payment or banking information is collected.',
    },
    {
      heading: 'Before launch',
      body: 'Before real accounts are enabled, this page will explain what data we collect, why we collect it, how long we keep it and how you can export or delete it.',
    },
  ],
}

export const termsContent: InfoContent = {
  title: 'Terms of Service',
  intro: 'This is a placeholder page. Final terms will be published before SubWatch is made available to the public.',
  sections: [
    {
      heading: 'Prototype use',
      body: 'SubWatch is currently a demonstration. Prices, plans and recommendations shown in the product are examples and are not financial advice.',
    },
    {
      heading: 'Before launch',
      body: 'The final terms will cover account use, subscription plans, acceptable use and our responsibilities and yours.',
    },
  ],
}
