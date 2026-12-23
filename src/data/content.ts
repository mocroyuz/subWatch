import type { InfoContent } from '../pages/info/InfoPage'

export const aboutContent: InfoContent = {
  title: 'About Banana Sub',
  intro:
    'Banana Sub helps people keep track of the subscriptions they pay for, stay aware of upcoming renewals and find more suitable options.',
  sections: [
    {
      heading: 'Why we are building it',
      body: 'Recurring payments are easy to start and easy to forget. Renewals arrive unnoticed. Banana Sub puts everything in one place so you can decide what is worth keeping.',
    },
    {
      heading: 'Where the product is today',
      body: 'Banana Sub is in early development and new features are added regularly. You add your subscriptions yourself, and Banana Sub never connects to your bank account. See our Privacy Policy for how your data is handled.',
    },
  ],
}
