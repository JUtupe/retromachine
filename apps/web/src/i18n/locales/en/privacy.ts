import type { privacy as plPrivacy } from "@/i18n/locales/pl/privacy";
import type { Translation } from "@/i18n/translation";

export const privacy = {
  pageTitle: "Privacy policy | Retromachine",
  backHome: "Back to the home page",
  title: "Privacy policy",
  tableOfContents: "Table of contents",

  intro: {
    scope:
      "This Privacy Policy sets out the <strong>rules for storing and accessing data on the Devices of Users</strong> who use the Website for the purposes of the provision of services by electronic means by the Controller, and the <strong>rules for collecting and processing the personal data of Users</strong>, which they have provided personally and voluntarily through the tools available on the Website.",
    terms:
      "This Privacy Policy is an integral part of the <terms>Terms of Service of the Website</terms>, which set out the rules, rights and obligations of Users who use the Website.",
  },

  voluntaryData: "Personal data provided voluntarily by Users:",
  statisticalData:
    "Statistical data collected with the User's consent (Google Analytics):",

  sections: {
    definitions: {
      title: "§1 Definitions",
      website:
        '<strong>Website</strong> - the website "Retromachine" operating at https://retromachine.eu',
      externalWebsite:
        "<strong>External Website</strong> - websites of partners, service providers or service recipients cooperating with the Controller",
      controller:
        '<strong>Website Administrator / Data Controller</strong> - the Administrator of the Website and the Controller of the Data (hereinafter the Controller) is the natural person "Wiktor Petryszyn", residing in Wrocław, who provides services by electronic means through the Website',
      user: "<strong>User</strong> - a natural person to whom the Controller provides services by electronic means through the Website.",
      device:
        "<strong>Device</strong> - an electronic device together with its software, through which the User gains access to the Website",
      cookies:
        "<strong>Cookies</strong> - text data collected in the form of files placed on the User's Device",
      gdpr: "<strong>GDPR</strong> - Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 on the protection of natural persons with regard to the processing of personal data and on the free movement of such data, and repealing Directive 95/46/EC (General Data Protection Regulation)",
      personalData:
        "<strong>Personal data</strong> - means any information relating to an identified or identifiable natural person (“data subject”); an identifiable natural person is one who can be identified, directly or indirectly, in particular by reference to an identifier such as a name, an identification number, location data, an online identifier or to one or more factors specific to the physical, physiological, genetic, mental, economic, cultural or social identity of that natural person",
      processing:
        "<strong>Processing</strong> - means any operation or set of operations which is performed on personal data or on sets of personal data, whether or not by automated means, such as collection, recording, organisation, structuring, storage, adaptation or alteration, retrieval, consultation, use, disclosure by transmission, dissemination or otherwise making available, alignment or combination, restriction, erasure or destruction;",
      restriction:
        "<strong>Restriction of processing</strong> - means the marking of stored personal data with the aim of limiting their processing in the future",
      profiling:
        "<strong>Profiling</strong> - means any form of automated processing of personal data consisting of the use of personal data to evaluate certain personal aspects relating to a natural person, in particular to analyse or predict aspects concerning that natural person's performance at work, economic situation, health, personal preferences, interests, reliability, behaviour, location or movements",
      consent:
        "<strong>Consent</strong> - consent of the data subject means any freely given, specific, informed and unambiguous indication of the data subject's wishes by which he or she, by a statement or by a clear affirmative action, signifies agreement to the processing of personal data relating to him or her",
      breach:
        "<strong>Personal data breach</strong> - means a breach of security leading to the accidental or unlawful destruction, loss, alteration, unauthorised disclosure of, or access to, personal data transmitted, stored or otherwise processed",
      pseudonymisation:
        "<strong>Pseudonymisation</strong> - means the processing of personal data in such a manner that the personal data can no longer be attributed to a specific data subject without the use of additional information, provided that such additional information is kept separately and is subject to technical and organisational measures to ensure that the personal data are not attributed to an identified or identifiable natural person",
      anonymisation:
        '<strong>Anonymisation</strong> - data anonymisation is an irreversible process of operations on data which destroys / overwrites "personal data", making it impossible to identify a given record or link it to a specific user or natural person.',
    },

    dataProtectionOfficer: {
      title: "§2 Data Protection Officer",
      notAppointed:
        "Pursuant to Art. 37 GDPR, the Controller has not appointed a Data Protection Officer.",
      contact:
        "In matters concerning the processing of data, including personal data, please contact the Controller directly.",
    },

    cookieTypes: {
      title: "§3 Types of Cookies",
      internal:
        "<strong>Internal Cookies</strong> - files placed on and read from the User's Device by the ICT system of the Website",
      external:
        "<strong>External Cookies</strong> - files placed on and read from the User's Device by the ICT systems of External Websites. Scripts of External Websites that may place Cookies on the User's Devices have been deliberately placed on the Website through scripts and services made available and installed on the Website",
      session:
        "<strong>Session Cookies</strong> - files placed on and read from the User's Device by the Website during a single session of the given Device. After the session ends, the files are deleted from the User's Device.",
      persistent:
        "<strong>Persistent Cookies</strong> - files placed on and read from the User's Device by the Website until they are deleted manually. The files are not deleted automatically after the Device session ends unless the User's Device is configured to delete Cookies after the Device session ends.",
    },

    dataSecurity: {
      title: "§4 Security of data storage",
      storage:
        "<strong>Mechanisms for storing and reading Cookies</strong> - The mechanisms for storing, reading and exchanging data between the Cookies saved on the User's Device and the Website are implemented through the built-in mechanisms of web browsers and do not allow other data to be retrieved from the User's Device, or data of other websites visited by the User, including personal data or confidential information. Transferring viruses, Trojan horses and other worms to the User's Device is also practically impossible.",
      internal:
        "<strong>Internal Cookies</strong> - the Cookies used by the Controller are safe for Users' Devices and do not contain scripts, content or information that could threaten the security of personal data or the security of the Device used by the User.",
      external:
        "<strong>External Cookies</strong> - The Controller takes all possible steps to verify and select the partners of the website with regard to the security of Users. The Controller selects well-known, large partners with global public trust to cooperate with. However, the Controller does not have full control over the content of Cookies originating from external partners. To the extent permitted by law, the Controller is not liable for the security of Cookies originating from External Websites, for their content, or for their use in accordance with the licence by the Scripts installed on the website. The list of partners is provided further on in the Privacy Policy.",
      control: {
        title: "Control of Cookies",
        settings:
          "The User may at any time, on their own, change the settings for saving, deleting and accessing the data of saved Cookies by any website",
        disabling:
          "Information on how to disable Cookies in the most popular desktop browsers is available on the page: <guide>how to disable cookies</guide> or from one of the providers listed:",
        browser: "Managing cookies in the <strong>{{browser}}</strong> browser",
        browserUrls: {
          chrome:
            "https://support.google.com/accounts/answer/61416?co=GENIE.Platform%3DDesktop&hl=en",
          opera: "https://help.opera.com/en/latest/web-preferences/",
          firefox:
            "https://support.mozilla.org/en-US/kb/block-websites-storing-cookies-site-data-firefox",
          edge: "https://support.microsoft.com/en-us/help/4027947/microsoft-edge-delete-cookies",
          safari: "https://support.apple.com/en-us/guide/safari/sfri11471/mac",
          internetExplorer:
            "https://windows.microsoft.com/en-us/internet-explorer/delete-manage-cookies#ie=ie-11",
        },
        deletion:
          "The User may at any time delete all Cookies saved so far using the tools of the User's Device through which the User uses the services of the Website.",
      },
      threats:
        "<strong>Threats on the User's side</strong> - The Controller uses all possible technical measures to ensure the security of the data placed in Cookies. It should be noted, however, that ensuring the security of this data depends on both parties, including the User's activity. The Controller takes no responsibility for the interception of this data, the impersonation of the User's session or the deletion of this data as a result of the conscious or unconscious activity of the User, or of viruses, Trojan horses and other spyware with which the User's Device may be or may have been infected. To protect themselves against these threats, Users should follow the <guide>recommendations for using the internet safely</guide>.",
      personalData:
        "<strong>Storage of personal data</strong> - The Controller assures that every effort is made to keep the processed personal data entered voluntarily by Users secure, and to ensure that access to it is limited and takes place in accordance with its intended use and the purposes of processing. The Controller also assures that every effort is made to protect the data held against loss by applying appropriate physical and organisational safeguards.",
    },

    cookiePurposes: {
      title: "§5 Purposes for which Cookies are used",
      access: "Improving and facilitating access to the Website",
      personalisation: "Personalising the Website for Users",
      signIn: "Making it possible to sign in to the website",
      statistics:
        "Keeping statistics (number of visits, screens opened, types of devices, etc.) - only with the User's consent",
      social: "Providing social networking services",
    },

    dataPurposes: {
      title: "§6 Purposes of processing personal data",
      voluntaryIntro:
        "Personal data provided voluntarily by Users is processed for one of the following purposes:",
      services: "Provision of electronic services:",
      account:
        "Services of registering and maintaining the User's account on the Website and the related functionalities",
      communication:
        "Communication between the Controller and Users in matters related to the Website and data protection",
      legitimateInterest: "Ensuring the legitimate interest of the Controller",
      automaticIntro:
        "Data collected automatically is processed for the following purposes:",
      statistics: "Keeping statistics - only with the User's consent",
      security:
        "Ensuring the operation and security of the Website, including protection against abuse (legitimate interest of the Controller)",
    },

    externalCookies: {
      title: "§7 Cookies of External Websites",
      partners:
        "On the Website, the Controller uses JavaScript scripts and web components of partners who may place their own cookies on the User's Device. Remember that in your browser settings you can decide for yourself which cookies may be used by individual websites. Below is a list of partners, or their services implemented on the Website, that may place cookies:",
      statistics: "Keeping statistics:",
      googlePolicyUrl: "https://policies.google.com/privacy?hl=en",
      script:
        "The Google Analytics script is loaded only after consent has been given in the banner. Without consent, the Website does not connect to Google Analytics and does not save its cookies, and all functions of the Website work without any change. After consent has been given, the cookies <code>_ga</code> and <code>_ga_*</code> are saved on the User's Device; they contain a random browser identifier and are valid for up to 14 months from the last visit.",
      consent:
        "Consent can be changed or withdrawn at any time: in the Settings (available after signing in), in the footer of the home page or with the button below. Withdrawing consent stops the collection of statistics and deletes the Google Analytics cookies. It does not affect the lawfulness of processing before its withdrawal.",
      thirdParties:
        "Services provided by third parties are beyond the control of the Controller. These parties may at any time change their terms of service, privacy policies, the purpose of data processing and the ways in which cookies are used.",
    },

    dataTypes: {
      title: "§8 Types of data collected",
      intro:
        "The Website collects data about Users. Some of the data is collected automatically, and some is personal data provided voluntarily by Users when signing up for the individual services offered by the Website.",
      automatic:
        "Data collected automatically for the operation and protection of the Website:",
      ipAddress: "IP address (constitutes personal data)",
      statistics: {
        browserId: "Random browser identifier saved in a cookie",
        browser: "Browser type and language",
        device: "Type of device and operating system",
        resolution: "Screen resolution",
        location:
          "Approximate location, determined on the basis of the IP address. Google Analytics does not save the IP address itself",
        screens:
          "Screens of the Website opened, in a general form (e.g. “team board”), without the identifiers of teams, retrospectives and invitations",
        time: "Time spent on individual screens",
        referrer:
          "Domain of the referring page and the campaign label from the link that led to the Website (the utm_source, utm_medium and utm_campaign parameters)",
        events:
          "Events: creating an account and signing in, choosing a sign-in button on the home page, creating and joining a team, copying an invitation, starting, joining, changing the stage of and ending a retrospective, using the features of the Website (warmup, reactions, planning poker, tasks, notes, drawing a person, gramophone) and the kind of error encountered. Events carry only numbers (e.g. of participants, cards or tasks) and the names of options available on the Website (e.g. the chosen game, stage or template)",
      },
      notShared:
        "The content of retrospectives and tasks, team names, first names, email addresses and account identifiers are not passed on to Google Analytics. The statistical data is linked to a random browser identifier, so it is pseudonymous, not anonymous.",
      registration: "Data collected during registration:",
      account: {
        name: "First name / last name / nickname",
        email: "Email address",
        avatar: "Avatar / Profile picture",
        ipAddress: "IP address (collected automatically)",
      },
    },

    dataAccess: {
      title: "§9 Access to personal data by third parties",
      recipient:
        "As a rule, the only recipient of the personal data provided by Users is the Controller. Data collected as part of the services provided is not resold to third parties or passed on to entities other than those listed below.",
      processors:
        "Access to the data (most often on the basis of a Data Processing Agreement) may be held by entities responsible for maintaining the infrastructure and services necessary to run the website, i.e.:",
      hetzner: "Hetzner Online GmbH - hosting of the Website and the database",
      amazon:
        "Amazon Web Services EMEA SARL - storage of database backups (Amazon S3)",
      google:
        "Google Ireland Limited - statistics of the Website (Google Analytics), only with the User's consent and to the extent described in §8",
    },

    dataProcessing: {
      title: "§10 Manner of processing personal data",
      transfer:
        "Personal data will not be transferred outside the European Union, unless it has been published as a result of an individual action of the User (e.g. entering a comment or a post), which will make the data available to every person visiting the website.",
      profiling:
        "Personal data will not be used for automated decision-making (profiling).",
      resale: "Personal data will not be resold to third parties.",
      statisticsTransfer:
        "Statistical data may be transferred outside the European Economic Area, in particular to Google LLC in the United States, on the basis of the European Commission's decision on the EU-US Data Privacy Framework or standard contractual clauses.",
      statisticsProfiling:
        "Statistical data will not be used for automated decision-making (profiling) or for the personalisation of ads.",
      statisticsResale: "Statistical data will not be resold to third parties.",
    },

    legalBases: {
      title: "§11 Legal bases for processing personal data",
      intro:
        "The Website collects and processes the data of Users on the basis of:",
      gdpr: "Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 on the protection of natural persons with regard to the processing of personal data and on the free movement of such data, and repealing Directive 95/46/EC (General Data Protection Regulation)",
      consent:
        "Art. 6(1)(a)<br/><small>the data subject has given consent to the processing of his or her personal data for one or more specific purposes (Google Analytics statistics)</small>",
      contract:
        "Art. 6(1)(b)<br/><small>processing is necessary for the performance of a contract to which the data subject is party or in order to take steps at the request of the data subject prior to entering into a contract</small>",
      legitimateInterest:
        "Art. 6(1)(f)<br/><small>processing is necessary for the purposes of the legitimate interests pursued by the controller or by a third party</small>",
      personalDataAct:
        "Act of 10 May 2018 on the Protection of Personal Data (Journal of Laws 2018, item 1000)",
      electronicCommunicationsAct:
        "Act of 12 July 2024 - Electronic Communications Law (Journal of Laws 2024, item 1221)",
      copyrightAct:
        "Act of 4 February 1994 on Copyright and Related Rights (Journal of Laws 1994, No. 24, item 83)",
    },

    retention: {
      title: "§12 Period of processing personal data",
      period:
        "As a rule, the personal data indicated is stored only for the period in which the Controller provides the Service within the Website. It is deleted or anonymised within 30 days of the end of the provision of services (e.g. the deletion of a registered user account)",
      exception:
        "An exception is a situation which requires securing the legitimate purposes of further processing of this data by the Controller. In such a situation, the Controller will store the data indicated, from the time the User requests its deletion, for no longer than 3 years in the event of a breach or suspected breach of the terms of service of the website by the User",
      statistics:
        "Event data linked to the browser identifier is stored in Google Analytics for 14 months and then deleted automatically. Aggregate reports that do not allow the User to be identified may be stored for longer.",
    },

    rights: {
      title: "§13 Rights of Users related to the processing of personal data",
      intro:
        "The Website collects and processes the data of Users on the basis of:",
      access:
        "<strong>Right of access to personal data</strong><br/>Users have the right to obtain access to their personal data, exercised upon a request submitted to the Controller",
      rectification:
        "<strong>Right to rectification of personal data</strong><br/>Users have the right to request from the Controller the rectification without undue delay of personal data that is inaccurate or / and the completion of incomplete personal data, exercised upon a request submitted to the Controller",
      erasure:
        "<strong>Right to erasure of personal data</strong><br/>Users have the right to request from the Controller the erasure of personal data without undue delay, exercised upon a request submitted to the Controller. In the case of user accounts, the erasure of data consists in the anonymisation of data that allows the User to be identified. The Controller reserves the right to withhold the fulfilment of a request for the erasure of data in order to protect the legitimate interest of the Controller (e.g. where the User has breached the Terms of Service or the data was obtained as a result of correspondence).",
      restriction:
        "<strong>Right to restriction of processing of personal data</strong><br/>Users have the right to restriction of the processing of personal data in the cases indicated in Art. 18 GDPR, including contesting the accuracy of personal data, exercised upon a request submitted to the Controller",
      portability:
        "<strong>Right to portability of personal data</strong><br/>Users have the right to obtain from the Controller the personal data concerning the User in a structured, commonly used and machine-readable format, exercised upon a request submitted to the Controller",
      objection:
        "<strong>Right to object to the processing of personal data</strong><br/>Users have the right to object to the processing of their personal data in the cases specified in Art. 21 GDPR, exercised upon a request submitted to the Controller",
      complaint:
        "<strong>Right to lodge a complaint</strong><br/>Users have the right to lodge a complaint with the supervisory authority responsible for the protection of personal data.",
    },

    contact: {
      title: "§14 Contact with the Controller",
      intro: "The Controller can be contacted in one of the following ways",
      email: "<strong>Email address</strong> - contact@retromachine.eu",
    },

    requirements: {
      title: "§15 Requirements of the Website",
      malfunctions:
        "Restricting the saving of and access to Cookies on the User's Device may cause some functions of the Website to work incorrectly.",
      liability:
        "The Controller bears no responsibility for functions of the Website that work incorrectly if the User restricts in any way the possibility of saving and reading Cookies.",
    },

    externalLinks: {
      title: "§16 External links",
      text: "On the Website - in articles, posts, entries or comments of Users - there may be links to external websites with which the Owner of the website does not cooperate. These links and the pages or files they point to may be dangerous for your Device or pose a threat to the security of your data. The Controller bears no responsibility for content located outside the Website.",
    },

    changes: {
      title: "§17 Changes to the Privacy Policy",
      anonymousData:
        "The Controller reserves the right to make any changes to this Privacy Policy without the need to inform Users about them with regard to the application and use of anonymous data or the use of Cookies.",
      personalData:
        "The Controller reserves the right to make any changes to this Privacy Policy with regard to the processing of Personal Data, of which the Controller will inform Users who have user accounts by email within 7 days of the change of the provisions. Continued use of the services means that the User has read and accepted the changes made to the Privacy Policy. If the User does not agree with the changes made, the User is obliged to delete their account from the Website.",
      publication:
        "Changes made to the Privacy Policy will be published on this subpage of the Website.",
      effectiveDate:
        "Changes made take effect at the moment of their publication.",
    },
  },
} as const satisfies Translation<typeof plPrivacy, "en">;
