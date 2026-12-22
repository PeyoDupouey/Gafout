/** FAQ de l'accueil, en français et en anglais. Les liens internes sont adaptés à la langue. */
import type { Lang } from './routes';

export interface FaqItem {
  question: string;
  answer: string;
}

const fr: FaqItem[] = [
  {
    question: 'Est-ce que Gafout collecte mes données ?',
    answer:
      'Non. Ton bilan reste dans ton navigateur, sur ton appareil. Il n’y a ni compte, ni mesure d’audience, ni publicité. Tu peux tout effacer en un clic depuis ton bilan.',
  },
  {
    question: 'Faut-il créer un compte ou importer quelque chose ?',
    answer:
      'Non. Tu coches simplement les services que tu utilises. Aucun fichier à importer, aucune connexion à tes comptes.',
  },
  {
    question: 'C’est quoi, la souveraineté numérique ?',
    answer:
      'C’est garder la main sur sa vie numérique. On en parle beaucoup pour les États et les entreprises, mais ça vaut aussi pour toi : savoir où vont tes données, quelle loi les protège, et pouvoir changer de service quand tu veux. Moins tu dépends des GAFAM, plus tu en as. Voir <a href="/nos-criteres#europe">ce que change une alternative européenne</a>.',
  },
  {
    question: 'Dois-je tout quitter d’un coup ?',
    answer:
      'Pas du tout. Commence par un seul service, celui qui te semble le plus simple ou le plus important. Chaque migration compte, et ton bilan suit ta progression.',
  },
  {
    question: 'Comment est calculé mon score de dépendance ?',
    answer:
      'Chaque usage (mail, téléphone, navigateur…) a un poids de 1 à 3 selon son importance dans ta vie numérique : ton mail compte plus que tes achats, par exemple. Le score est la part de ce poids qui dépend encore des GAFAM. Le barème complet est public sur la page <a href="/comment-on-calcule-ton-score">Comment on calcule ton score</a>.',
  },
  {
    question: 'Comment choisissez-vous les alternatives ?',
    answer:
      'On vérifie 4 critères : indépendante des GAFAM, tes données ne sont pas le produit, aucun pisteur publicitaire connu, pratiques vérifiables. Une alternative imparfaite mais bien moins intrusive (Qobuz, Qwant, Le Chat…) est affichée « Avec réserves », avec le problème expliqué. Tout est sur la page <a href="/nos-criteres">Nos critères</a>.',
  },
  {
    question: 'C’est gratuit ? Qui est derrière Gafout ?',
    answer:
      'Oui, gratuit et open source. Gafout est un projet étudiant : tu peux lire le code, signaler une erreur ou proposer une amélioration sur <a href="https://github.com/PeyoDupouey/Gafout">GitHub</a>.',
  },
];

const en: FaqItem[] = [
  {
    question: 'Does Gafout collect my data?',
    answer:
      'No. Your check-up stays in your browser, on your device. There is no account, no analytics and no advertising. You can erase everything in one click from your check-up.',
  },
  {
    question: 'Do I need to create an account or import anything?',
    answer: 'No. You simply tick the services you use. No file to import, no connection to your accounts.',
  },
  {
    question: 'What is digital sovereignty?',
    answer:
      'It means staying in control of your digital life. It is often discussed for countries and companies, but it applies to you too: knowing where your data goes, which law protects it, and being able to change services whenever you want. The less you depend on Big Tech, the more of it you have. See <a href="/en/our-criteria#europe">what a European alternative changes</a>.',
  },
  {
    question: 'Do I have to quit everything at once?',
    answer:
      'Not at all. Start with a single service, the one that seems simplest or most important to you. Every switch counts, and your check-up tracks your progress.',
  },
  {
    question: 'How is my dependence score calculated?',
    answer:
      'Each use (email, phone, browser…) has a weight from 1 to 3 depending on how much it matters in your digital life: your email counts more than your shopping, for example. The score is the share of this weight that still depends on Big Tech. The full scale is public on the page <a href="/en/how-your-score-works">How your score works</a>.',
  },
  {
    question: 'How do you choose the alternatives?',
    answer:
      'We check 4 criteria: independent of Big Tech, your data is not the product, no known advertising tracker, verifiable practices. An imperfect but much less intrusive alternative (Qobuz, Qwant, Le Chat…) is shown “With reservations”, with the problem explained. Everything is on the page <a href="/en/our-criteria">Our criteria</a>.',
  },
  {
    question: 'Is it free? Who is behind Gafout?',
    answer:
      'Yes, free and open source. Gafout is a student project: you can read the code, report an error or suggest an improvement on <a href="https://github.com/PeyoDupouey/Gafout">GitHub</a>.',
  },
];

export const homeFaq = (lang: Lang) => (lang === 'en' ? en : fr);
