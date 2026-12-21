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
      body: 'SubWatch is in early development and new features are added regularly. You add your subscriptions yourself, and SubWatch never connects to your bank account. See our Privacy Policy for how your data is handled.',
    },
  ],
}
