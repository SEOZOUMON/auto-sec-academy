import { taraCase } from "./taraEvidence";

export const interfaceRequirement = taraCase.requirement;

export const interfaceResponsibilities = [
  { label: "Constructeur", activity: "Définir le contexte véhicule, les modes de fonctionnement et les critères d’acceptation.", deliverable: "Exigence versionnée, hypothèses d’intégration et critères de vérification.", receiver: "Fournisseur" },
  { label: "Fournisseur", activity: "Mettre en œuvre la règle sur la version de passerelle livrée et la vérifier sur son banc.", deliverable: "Référence du logiciel et de la configuration, rapport d’essai et écarts ouverts.", receiver: "Constructeur" },
  { label: "Validation véhicule", activity: "Vérifier le comportement de la passerelle intégrée avec les signaux et les modes du véhicule.", deliverable: "Relevés corrélés de l’autorisation en Maintenance et du refus en Normal, avec périmètre et verdict.", receiver: "Responsable de l’acceptation" },
  { label: "Suivi produit", activity: "Partager les écarts et les changements qui affectent une exigence ou les preuves associées.", deliverable: "Fiche d’écart avec version, impact estimé, responsable et conditions de clôture.", receiver: "Référents des deux organisations" },
] as const;

export const interfaceAssessment = [
  { id: "responsibility", prompt: "Qui produit la preuve de vérification du logiciel de passerelle sur le banc fournisseur ?", options: [
    "Le constructeur, à partir du plan véhicule uniquement.",
    "Le fournisseur, avec la version testée, la configuration et les résultats.",
    "Aucune équipe tant que l’essai véhicule n’a pas commencé.",
  ], correct: 1, reason: "Dans cet accord fictif, le fournisseur vérifie sa livraison et transmet le rapport au constructeur." },
  { id: "version", prompt: "Le rapport fournisseur est marqué GW-3.4 et la livraison candidate porte GW-3.5. Que faut-il demander ?", options: [
    "La mise à jour du titre du rapport.",
    "La clôture immédiate si le nom de la passerelle est inchangé.",
    "Une preuve qui couvre GW-3.5, ou une analyse documentée justifiant la réutilisation des essais.",
  ], correct: 2, reason: "Vérifie le lien entre la livraison et les preuves avant d’accepter une couverture d’essai." },
  { id: "integration", prompt: "Quel constat permet de vérifier l’exigence sur le véhicule intégré ?", options: [
    "Le passage prévu en Maintenance et le refus prévu en Normal, observés sur la même route au point de mesure.",
    "La présence de la règle dans le fichier de configuration uniquement.",
    "Le refus dans les deux modes.",
  ], correct: 0, reason: "Les essais intégrés vérifient les deux comportements exigés et leur contexte véhicule." },
  { id: "closure", prompt: "Un écart reste ouvert après l’essai. Que faut-il consigner avant la décision d’acceptation ?", options: [
    "Une date de clôture estimée sans autre information.",
    "Le périmètre, les versions, la personne responsable et les preuves requises pour clore l’écart.",
    "Le statut « accepté » dès transmission de l’écart.",
  ], correct: 1, reason: "L’accord doit rendre le suivi et la décision traçables pour les deux organisations." },
] as const;

export const interfaceWorksheet = [
  "# Accord d’interface cybersécurité — passerelle fictive",
  "",
  "Exigence de référence : " + interfaceRequirement,
  "",
  "| Activité | Responsable | Destinataire | Livrable et version | Critère d’acceptation |",
  "| --- | --- | --- | --- | --- |",
  ...interfaceResponsibilities.map(({ activity }) => `| ${activity} | À compléter | À compléter | À compléter | À compléter |`),
  "",
  "## Écarts et changements",
  "Référence de l’écart, version concernée, responsable et preuves requises pour la clôture.",
  "",
  "## Décision et limites",
  "Indique qui accepte la livraison, les hypothèses couvertes et les vérifications restant ouvertes.",
].join("\n") + "\n";
