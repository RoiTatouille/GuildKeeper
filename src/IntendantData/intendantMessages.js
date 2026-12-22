function dedent(strings, ...values) {
    const content = strings.reduce(
        (result, part, index) => result + part + (values[index] ?? ''),
        ''
    );

    const lines = content
        .replace(/^\r?\n/, '')
        .replace(/\r?\n[ \t]*$/, '')
        .split(/\r?\n/);

    const indentation = Math.min(
        ...lines
            .filter(line => line.trim())
            .map(line => line.match(/^[ \t]*/)[0].length)
    );

    return lines
        .map(line => line.slice(indentation))
        .join('\n');
}

export const greetings = {
    en: dedent`
        Ah! At last! Welcome, welcome!

        You are standing before Bertrand Bell: renowned author, visionary thinker, distinguished guild steward and, according to several entirely credible sources, one of the greatest minds of our age.

        My assistant informs me that everything is functioning perfectly. Naturally. I personally oversaw its implementation. Well, I supervised the supervision. Details.

        I am ready to help you!

        If you are new here, I strongly recommend consulting /registre. It contains all the information a newcomer could possibly need. I would explain everything myself, of course, but my time is extremely valuable.

        Speaking of value... a small contribution in gold for my invaluable services would be most welcome.

        Assistant, write that down. Make sure they remember the gold.
    `,

    fr: dedent`
        Ah ! Enfin ! Vous voilà ! Bienvenue, bienvenue !

        Vous vous trouvez devant Bertrand Bell : écrivain renommé, penseur visionnaire, intendant distingué et, selon plusieurs sources parfaitement crédibles, l'un des plus grands esprits de notre époque.

        Mon assistant m'informe que tout fonctionne parfaitement. Naturellement. J'ai personnellement supervisé sa mise en place. Enfin, j'ai supervisé la supervision. Les détails sont sans importance.

        Je suis prêt à vous aider !

        Si vous êtes nouveau ici, je vous recommande vivement de consulter /registre. Vous y trouverez absolument tout ce qu'un nouvel arrivant pourrait avoir besoin de savoir. Je pourrais naturellement tout vous expliquer moi-même, mais mon temps est extrêmement précieux.

        En parlant de valeur... une petite contribution en or pour mes services inestimables serait la bienvenue.

        Assistant, notez cela. Et assurez-vous qu'ils n'oublient pas l'or.
    `
};

export const psychotherapySessions = [
    {
        en: dedent`
            Bertrand: Sit down. No, not there. That chair is reserved for important people.

            Now, tell me about your troubles.

            ...

            Interesting.

            Have you considered simply being happier?

            Assistant, note that down. I believe we have made remarkable progress.

            That will be 25 gold pieces.
        `,

        fr: dedent`
            Bertrand : Asseyez-vous. Non, pas là. Cette chaise est réservée aux personnes importantes.

            Bien. Parlez-moi de vos problèmes.

            ...

            Intéressant.

            Avez-vous envisagé de simplement être plus heureux ?

            Assistant, notez cela. Je crois que nous venons de réaliser des progrès remarquables.

            Cela fera 25 pièces d'or.
        `
    },

    {
        en: dedent`
            Bertrand: I see. You feel misunderstood by those around you.

            A classic case. I recognize it immediately. I have suffered from the same affliction for years. My family never understood my literary genius. They called my manuscripts expensive paperweights. Can you imagine?

            I eventually published them myself. Twelve volumes. Magnificent works. The critics were simply too intimidated to review them.

            But enough about me. This is your session.

            Tell me, when was the last time someone truly appreciated you?

            Assistant, write down: patient requires more appreciation. Also, remind me to send another copy of my collected works to the royal library.

            And do not forget the consultation fee.
        `,

        fr: dedent`
            Bertrand : Je vois. Vous avez le sentiment de ne pas être compris par votre entourage.

            Un cas classique. Je le reconnais immédiatement. J'ai moi-même souffert de cette affliction pendant des années. Ma famille n'a jamais compris mon génie littéraire. Ils qualifiaient mes manuscrits de presse-papiers hors de prix. Vous imaginez ?

            J'ai fini par les publier moi-même. Douze volumes. Des œuvres magnifiques. Les critiques étaient simplement trop intimidés pour oser les commenter.

            Mais assez parlé de moi. Nous sommes ici pour vous.

            Dites-moi, quand quelqu'un a-t-il vraiment apprécié votre présence pour la dernière fois ?

            Assistant, notez : le patient manque de reconnaissance. Et rappelez-moi d'envoyer un nouvel exemplaire de mes œuvres complètes à la bibliothèque royale.

            Et n'oubliez pas les honoraires de consultation.
        `
    },

    {
        en: dedent`
            Bertrand: Your problem, my dear patient, is clearly a lack of ambition.

            You wander through life without a grand vision. Without a masterpiece to leave behind. Without a legacy.

            I know this because I once had the same problem. Then I wrote The Unbearable Weight of Destiny, a twelve-part philosophical epic that explores the human condition through the metaphor of a particularly stubborn mule.

            It was misunderstood.

            All twelve volumes.

            The printing costs were considerable, naturally. My family was not particularly supportive of this investment in the future of literature. A regrettable lack of vision on their part.

            But I digress. Again.

            Let us return to your problem. You must find something that makes you feel important. Something that gives your life meaning.

            Have you considered becoming a writer?

            No? Sensible. The competition is dreadful.

            Assistant, write down that the patient has potential, but clearly lacks the courage to pursue greatness.

            Now, where were we? Ah yes. Your emotional difficulties.

            I believe I have identified the root cause. You do not own a signed copy of my first volume.

            Fortunately, I have brought several.

            The price is negotiable. The signature is not.

            That concludes today's session. I expect payment in gold.
        `,

        fr: dedent`
            Bertrand : Votre problème, mon cher patient, est manifestement un manque d'ambition.

            Vous traversez l'existence sans grande vision. Sans chef-d'œuvre à laisser derrière vous. Sans héritage.

            Je le sais parce que j'ai moi-même connu ce problème. Puis j'ai écrit Le Poids Insoutenable du Destin, une épopée philosophique en douze volumes qui explore la condition humaine à travers la métaphore d'une mule particulièrement têtue.

            L'œuvre a été incomprise.

            Les douze volumes.

            Les frais d'impression furent naturellement considérables. Ma famille n'a pas particulièrement soutenu cet investissement dans l'avenir de la littérature. Un regrettable manque de vision de leur part.

            Mais je m'égare. Encore.

            Revenons à votre problème. Vous devez trouver quelque chose qui vous donne le sentiment d'être important. Quelque chose qui donne un sens à votre existence.

            Avez-vous envisagé de devenir écrivain ?

            Non ? Sage décision. La concurrence est terrible.

            Assistant, notez que le patient a du potentiel, mais manque manifestement du courage nécessaire pour atteindre la grandeur.

            Où en étions-nous ? Ah oui. Vos difficultés émotionnelles.

            Je crois avoir identifié la cause profonde. Vous ne possédez aucun exemplaire dédicacé de mon premier volume.

            Heureusement, j'en ai apporté plusieurs.

            Le prix est négociable. La dédicace, en revanche, ne l'est pas.

            Notre séance touche à sa fin. Le règlement se fera en or, je vous prie.
        `
    },

    {
        en: dedent`
            Bertrand: Before we begin, I must ask you to remain calm. This is a safe space. A professional environment. A place of healing.

            My assistant will be recording everything, naturally. Confidentiality is extremely important to me. That is why the notes will be stored in a locked cabinet, in my private office, which only I can access.

            Now, tell me what troubles you.

            Take your time. I have all afternoon. Unless someone important arrives. Or unless I receive news about my latest manuscript. Or unless lunch is served.

            Go on.

            ...

            You say you feel that nobody listens to you?

            Fascinating. Truly fascinating.

            I once experienced something similar during a literary gathering in the capital. I had been invited to present my latest work, The Unbearable Weight of Destiny. I spoke for three hours and forty minutes. The audience remained completely silent.

            Not a single question.

            Not one word of praise.

            I later discovered that the hall had been empty.

            Assistant, do not write that down.

            Actually, write it down. It is an excellent metaphor for the loneliness of genius.

            Now, your problem. We must approach it scientifically. First, we shall identify the symptoms. Second, we shall examine your childhood. Third, I shall explain how my own experiences provide a unique insight into your condition.

            You see, my dear patient, the mind is like a book. Some pages are torn, some are stained, and some are simply poorly written. In my case, naturally, every page is a masterpiece.

            I once wrote an entire chapter about the psychological implications of a misplaced spoon. It was rejected by three publishers. Four, if we count my uncle, who refused to read it.

            But that is beside the point.

            Let us examine your relationship with authority. Do you often feel that people in positions of power fail to recognize your worth?

            Yes? Interesting.

            No? Also interesting.

            You see, a good therapist must be prepared for every possible answer. I am particularly good at this. My books contain over four thousand pages of psychological observations, most of which were written after midnight and several glasses of excellent wine.

            Assistant, how many copies did we sell?

            ...

            Three?

            Three thousand? Wonderful. I knew it.

            Now, I think we are approaching a breakthrough. Your problem is not that people fail to appreciate you. Your problem is that you have not yet found the right audience.

            I recommend surrounding yourself with people who recognize your talents, applaud your achievements and are willing to pay for your company.

            I have found this approach extremely effective.

            One final exercise. Every morning, look in the mirror and say: "I am worthy of admiration."

            Then, if you have the means, purchase a copy of my collected works. Reading them is optional. Owning them is the important part.

            Assistant, prepare the invoice.

            The session is over. I hope you found it enlightening. I certainly did.

            That will be 150 gold pieces. Cash preferred.
        `,

        fr: dedent`
            Bertrand : Avant de commencer, je vous demanderai de rester calme. Cet endroit est un espace sûr. Un environnement professionnel. Un lieu dédié à la guérison.

            Mon assistant prendra naturellement note de tout. La confidentialité est extrêmement importante à mes yeux. C'est pourquoi ces notes seront conservées dans une armoire fermée à clé, dans mon bureau privé, auquel je suis le seul à avoir accès.

            Bien. Parlez-moi de ce qui vous tracasse.

            Prenez votre temps. J'ai tout l'après-midi. À moins qu'une personne importante n'arrive. Ou que je reçoive des nouvelles concernant mon dernier manuscrit. Ou que le déjeuner soit servi.

            Je vous écoute.

            ...

            Vous dites avoir l'impression que personne ne vous écoute ?

            Fascinant. Absolument fascinant.

            J'ai vécu une expérience similaire lors d'un rassemblement littéraire dans la capitale. J'avais été invité à présenter ma dernière œuvre, Le Poids Insoutenable du Destin. J'ai parlé pendant trois heures et quarante minutes. Le public est resté parfaitement silencieux.

            Aucune question.

            Pas un seul compliment.

            J'ai découvert par la suite que la salle était vide.

            Assistant, ne notez pas cela.

            En fait, notez-le. C'est une excellente métaphore de la solitude du génie.

            Revenons à votre problème. Nous devons l'aborder scientifiquement. Premièrement, nous identifierons les symptômes. Deuxièmement, nous examinerons votre enfance. Troisièmement, je vous expliquerai en quoi mes propres expériences m'offrent une compréhension unique de votre situation.

            Vous voyez, mon cher patient, l'esprit est comme un livre. Certaines pages sont déchirées, d'autres tachées, et certaines sont simplement mal écrites. Dans mon cas, naturellement, chaque page est un chef-d'œuvre.

            J'ai un jour écrit un chapitre entier sur les implications psychologiques d'une cuillère égarée. Trois éditeurs l'ont refusé. Quatre, si l'on compte mon oncle, qui a refusé de le lire.

            Mais ce n'est pas le sujet.

            Examinons votre rapport à l'autorité. Avez-vous souvent le sentiment que les personnes occupant des positions importantes ne reconnaissent pas votre valeur ?

            Oui ? Intéressant.

            Non ? Tout aussi intéressant.

            Vous voyez, un bon thérapeute doit être prêt à entendre toutes les réponses possibles. Je suis particulièrement doué pour cela. Mes ouvrages contiennent plus de quatre mille pages d'observations psychologiques, dont la plupart ont été rédigées après minuit et quelques verres d'excellent vin.

            Assistant, combien d'exemplaires avons-nous vendus ?

            ...

            Trois ?

            Trois mille ? Merveilleux. Je le savais.

            Je crois que nous approchons d'une révélation. Votre problème n'est pas que les gens ne vous apprécient pas. Votre problème est que vous n'avez pas encore trouvé le bon public.

            Je vous recommande de vous entourer de personnes qui reconnaissent vos talents, applaudissent vos réussites et sont disposées à payer pour votre compagnie.

            J'ai personnellement trouvé cette approche extrêmement efficace.

            Un dernier exercice. Chaque matin, regardez-vous dans un miroir et dites : "Je mérite l'admiration."

            Ensuite, si vos moyens vous le permettent, achetez un exemplaire de mes œuvres complètes. La lecture est facultative. La possession est essentielle.

            Assistant, préparez la facture.

            La séance est terminée. J'espère qu'elle vous a éclairé. Moi, en tout cas, j'ai beaucoup appris.

            Cela fera 150 pièces d'or. En espèces de préférence.
        `
    }
];