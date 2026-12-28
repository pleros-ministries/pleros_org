import { neon } from "@neondatabase/serverless";
import { config } from "dotenv";

config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL_UNPOOLED!);

type Row = { sn: number; title: string; series: string; date: string | null; audioUrl: string };

const teachings: Row[] = [
  // ── Faith & Growth ──────────────────────────────────────────────────────────
  { sn: 1, title: "Understanding the Gospel - Mar. 17, 2021", series: "Faith & Growth", date: "Mar 17, 2021", audioUrl: "https://media.pleros.org/library/001-understanding-the-gospel.mp3" },
  { sn: 2, title: "Our Redemption in Christ - Apr. 10, 2021", series: "Faith & Growth", date: "Apr 10, 2021", audioUrl: "https://media.pleros.org/library/002-our-redemption-in-christ.mp3" },
  { sn: 3, title: "Who We Are in Christ - Apr. 10, 2021", series: "Faith & Growth", date: "Apr 10, 2021", audioUrl: "https://media.pleros.org/library/003-who-we-are-in-christ.mp3" },
  { sn: 4, title: "Devotion - Our Fellowship with the Father - Apr. 11, 2021", series: "Faith & Growth", date: "Apr 11, 2021", audioUrl: "https://media.pleros.org/library/004-devotion-our-fellowship-with-the-father.mp3" },
  { sn: 5, title: "Supplication - the Ministry of Prayer - Apr. 11, 2021", series: "Faith & Growth", date: "Apr 11, 2021", audioUrl: "https://media.pleros.org/library/005-supplication-the-ministry-of-prayer.mp3" },
  { sn: 6, title: "New Tongues - Apr. 11, 2021", series: "Faith & Growth", date: "Apr 11, 2021", audioUrl: "https://media.pleros.org/library/006-new-tongues.mp3" },
  { sn: 7, title: "You May All Prophesy - Apr. 11, 2021", series: "Faith & Growth", date: "Apr 11, 2021", audioUrl: "https://media.pleros.org/library/007-you-may-all-prophesy.mp3" },
  { sn: 8, title: "Being a Disciple of Christ - Apr. 18, 2021", series: "Faith & Growth", date: "Apr 18, 2021", audioUrl: "https://media.pleros.org/library/008-being-a-disciple-of-christ.mp3" },
  { sn: 9, title: "Serving the Lord - Apr. 18, 2021", series: "Faith & Growth", date: "Apr 18, 2021", audioUrl: "https://media.pleros.org/library/009-serving-the-lord.mp3" },
  { sn: 10, title: "Church - the Family of God - Apr. 18, 2021", series: "Faith & Growth", date: "Apr 18, 2021", audioUrl: "https://media.pleros.org/library/010-church-the-family-of-god.mp3" },
  { sn: 11, title: "Knowing God in Truth - Apr. 18, 2021", series: "Faith & Growth", date: "Apr 18, 2021", audioUrl: "https://media.pleros.org/library/011-knowing-god-in-truth.mp3" },
  { sn: 12, title: "Growing up Spiritually - Apr. 21, 2021", series: "Faith & Growth", date: "Apr 21, 2021", audioUrl: "https://media.pleros.org/library/012-growing-up-spiritually.mp3" },
  { sn: 13, title: "You Shall Have What You Say - Apr. 25, 2021", series: "Faith & Growth", date: "Apr 25, 2021", audioUrl: "https://media.pleros.org/library/013-you-shall-have-what-you-say.mp3" },
  { sn: 14, title: "Ministering and Receiving Christ's Healing Power - Apr. 25, 2021", series: "Faith & Growth", date: "Apr 25, 2021", audioUrl: "https://media.pleros.org/library/014-ministering-and-receiving-christs-healing-power.mp3" },
  { sn: 15, title: "Being Led by the Spirit of God - Apr. 25, 2021", series: "Faith & Growth", date: "Apr 25, 2021", audioUrl: "https://media.pleros.org/library/015-being-led-by-the-spirit-of-god.mp3" },
  { sn: 16, title: "Ministering the Gifts of the Spirit - Apr. 25, 2021", series: "Faith & Growth", date: "Apr 25, 2021", audioUrl: "https://media.pleros.org/library/016-ministering-the-gifts-of-the-spirit.mp3" },
  { sn: 17, title: "True Worship - May 9, 2021", series: "Faith & Growth", date: "May 9, 2021", audioUrl: "https://media.pleros.org/library/017-true-worship.mp3" },
  { sn: 19, title: "Bible Truth on Giving - May 9, 2021", series: "Faith & Growth", date: "May 9, 2021", audioUrl: "https://media.pleros.org/library/019-bible-truth-on-giving.mp3" },
  { sn: 20, title: "Walking in Love and Honour - Jun. 2, 2021", series: "Faith & Growth", date: "Jun 2, 2021", audioUrl: "https://media.pleros.org/library/020-walking-in-love-and-honour.mp3" },
  { sn: 21, title: "Following God's Plan for Your Life - Jun. 16, 2021", series: "Faith & Growth", date: "Jun 16, 2021", audioUrl: "https://media.pleros.org/library/021-following-gods-plan-for-your-life.mp3" },
  { sn: 22, title: "The Doctrine and Practice of Holy Ghost Meetings - May 26, 2021", series: "Faith & Growth", date: "May 26, 2021", audioUrl: "https://media.pleros.org/library/022-the-doctrine-and-practice-of-holy-ghost-meetings.mp3" },
  { sn: 23, title: "The Forgiveness of Sins - Jan. 12, 2022", series: "Faith & Growth", date: "Jan 12, 2022", audioUrl: "https://media.pleros.org/library/023-the-forgiveness-of-sins.mp3" },
  { sn: 24, title: "The Baptism of the Holy Ghost - Jan. 19, 2022", series: "Faith & Growth", date: "Jan 19, 2022", audioUrl: "https://media.pleros.org/library/024-the-baptism-of-the-holy-ghost.mp3" },
  { sn: 25, title: "How to Receive God's Word for Growth - Mar. 2, 2022", series: "Faith & Growth", date: "Mar 2, 2022", audioUrl: "https://media.pleros.org/library/025-how-to-receive-gods-word-for-growth.mp3" },
  { sn: 26, title: "Handling Material Pursuits as a Believer - Feb. 9, 2022", series: "Faith & Growth", date: "Feb 9, 2022", audioUrl: "https://media.pleros.org/library/026-handling-material-pursuits-as-a-believer.mp3" },
  { sn: 27, title: "Handling Relationships as a Believer - Feb. 16, 2022", series: "Faith & Growth", date: "Feb 16, 2022", audioUrl: "https://media.pleros.org/library/027-handling-relationships-as-a-believer.mp3" },
  { sn: 28, title: "The Believer's Guide to Bible Study - Mar. 9, 2022", series: "Faith & Growth", date: "Mar 9, 2022", audioUrl: "https://media.pleros.org/library/028-the-believers-guide-to-bible-study.mp3" },
  { sn: 29, title: "Biblical Membership in the Local Church - Jan. 29, 2023", series: "Faith & Growth", date: "Jan 29, 2023", audioUrl: "https://media.pleros.org/library/029-biblical-membership-in-the-local-church.mp3" },
  { sn: 30, title: "Why the Church - Oct. 20, 2023", series: "Faith & Growth", date: "Oct 20, 2023", audioUrl: "https://media.pleros.org/library/030-why-the-church.mp3" },
  // ── Gospel & Truth ──────────────────────────────────────────────────────────
  { sn: 31, title: "Finding Your Purpose in Life - Oct. 22, 2023", series: "Gospel & Truth", date: "Oct 22, 2023", audioUrl: "https://media.pleros.org/library/031-finding-your-purpose-in-life.mp3" },
  { sn: 32, title: "Why You Should Not Be Afraid of Hell - Oct. 25, 2023", series: "Gospel & Truth", date: "Oct 25, 2023", audioUrl: "https://media.pleros.org/library/032-why-you-should-not-be-afraid-of-hell.mp3" },
  { sn: 33, title: "The Reason for Holy Ghost Meetings - Nov. 1, 2023", series: "Gospel & Truth", date: "Nov 1, 2023", audioUrl: "https://media.pleros.org/library/033-the-reason-for-holy-ghost-meetings.mp3" },
  { sn: 34, title: "Recognizing the True Value of Redemption (Part 1) - Nov. 10, 2023", series: "Gospel & Truth", date: "Nov 10, 2023", audioUrl: "https://media.pleros.org/library/034-recognizing-the-true-value-of-redemption-part-1.mp3" },
  { sn: 35, title: "Recognizing the True Value of Redemption (Part 2) - Nov. 12, 2023", series: "Gospel & Truth", date: "Nov 12, 2023", audioUrl: "https://media.pleros.org/library/035-recognizing-the-true-value-of-redemption-part-2.mp3" },
  { sn: 37, title: "Growing in Commitment - Nov. 19, 2023", series: "Gospel & Truth", date: "Nov 19, 2023", audioUrl: "https://media.pleros.org/library/037-growing-in-commitment.mp3" },
  { sn: 38, title: "The Life of Devotion - Nov. 30, 2023", series: "Gospel & Truth", date: "Nov 30, 2023", audioUrl: "https://media.pleros.org/library/038-the-life-of-devotion.mp3" },
  { sn: 39, title: "The Renewing of Your Mind - Dec. 3, 2023", series: "Gospel & Truth", date: "Dec 3, 2023", audioUrl: "https://media.pleros.org/library/039-the-renewing-of-your-mind.mp3" },
  { sn: 40, title: "Understanding Prayer - Dec. 8, 2023", series: "Gospel & Truth", date: "Dec 8, 2023", audioUrl: "https://media.pleros.org/library/040-understanding-prayer.mp3" },
  { sn: 41, title: "The Implication of the New Creation - Dec. 10, 2023", series: "Gospel & Truth", date: "Dec 10, 2023", audioUrl: "https://media.pleros.org/library/041-the-implication-of-the-new-creation.mp3" },
  { sn: 42, title: "Fulfillment in Life - Dec. 13, 2023", series: "Gospel & Truth", date: "Dec 13, 2023", audioUrl: "https://media.pleros.org/library/042-fulfillment-in-life.mp3" },
  { sn: 43, title: "Running the Race - Jan. 5, 2024", series: "Gospel & Truth", date: "Jan 5, 2024", audioUrl: "https://media.pleros.org/library/043-running-the-race.mp3" },
  { sn: 44, title: "The Defeat of the Devil: Past, Present, and Future - Jan. 7, 2024", series: "Gospel & Truth", date: "Jan 7, 2024", audioUrl: "https://media.pleros.org/library/044-the-defeat-of-the-devil-past-present-and-future.mp3" },
  { sn: 45, title: "The Compelling Force of the Gospel - Jan. 12, 2024", series: "Gospel & Truth", date: "Jan 12, 2024", audioUrl: "https://media.pleros.org/library/045-the-compelling-force-of-the-gospel.mp3" },
  // ── The New Creation ────────────────────────────────────────────────────────
  { sn: 46, title: "Deliverance - Jan. 14, 2024", series: "The New Creation", date: "Jan 14, 2024", audioUrl: "https://media.pleros.org/library/046-deliverance.mp3" },
  { sn: 48, title: "Making Right Decisions (Part 1) - Jan. 28, 2024", series: "The New Creation", date: "Jan 28, 2024", audioUrl: "https://media.pleros.org/library/048-making-right-decisions-part-1.mp3" },
  { sn: 49, title: "Making Right Decisions (Part 2) - Feb. 2, 2024", series: "The New Creation", date: "Feb 2, 2024", audioUrl: "https://media.pleros.org/library/049-making-right-decisions-part-2.mp3" },
  { sn: 50, title: "The Role of the Spirit in Decision Making - Jan. 28, 2024", series: "The New Creation", date: "Jan 28, 2024", audioUrl: "https://media.pleros.org/library/050-the-role-of-the-spirit-in-decision-making.mp3" },
  { sn: 51, title: "The Decision of a Local Church - Feb. 16, 2024", series: "The New Creation", date: "Feb 16, 2024", audioUrl: "https://media.pleros.org/library/051-the-decision-of-a-local-church.mp3" },
  { sn: 52, title: "How to Worship - Feb. 18, 2024", series: "The New Creation", date: "Feb 18, 2024", audioUrl: "https://media.pleros.org/library/052-how-to-worship.mp3" },
  { sn: 53, title: "Concerning Ministry Gifts - Feb. 25, 2024", series: "The New Creation", date: "Feb 25, 2024", audioUrl: "https://media.pleros.org/library/053-concerning-ministry-gifts.mp3" },
  { sn: 54, title: "Why You Should Speak with Tongues - Mar. 1, 2024", series: "The New Creation", date: "Mar 1, 2024", audioUrl: "https://media.pleros.org/library/054-why-you-should-speak-with-tongues.mp3" },
  { sn: 55, title: "Wisdom Living as a Christian - Mar. 3, 2024", series: "The New Creation", date: "Mar 3, 2024", audioUrl: "https://media.pleros.org/library/055-wisdom-living-as-a-christian.mp3" },
  { sn: 56, title: "How to Know the Truth - Mar. 8, 2024", series: "The New Creation", date: "Mar 8, 2024", audioUrl: "https://media.pleros.org/library/056-how-to-know-the-truth.mp3" },
  { sn: 57, title: "The Emotions of the New Creation - Mar. 10, 2024", series: "The New Creation", date: "Mar 10, 2024", audioUrl: "https://media.pleros.org/library/057-the-emotions-of-the-new-creation.mp3" },
  { sn: 58, title: "The Emotions of the New Creation (Part 2) - Mar. 22, 2024", series: "The New Creation", date: "Mar 22, 2024", audioUrl: "https://media.pleros.org/library/058-the-emotions-of-the-new-creation-part-2.mp3" },
  { sn: 59, title: "Right Living - Mar. 24, 2024", series: "The New Creation", date: "Mar 24, 2024", audioUrl: "https://media.pleros.org/library/059-right-living.mp3" },
  { sn: 60, title: "The Power of the Tongue - Apr. 5, 2024", series: "The New Creation", date: "Apr 5, 2024", audioUrl: "https://media.pleros.org/library/060-the-power-of-the-tongue.mp3" },
  { sn: 61, title: "The Nature of Faith - Apr. 7, 2024", series: "The New Creation", date: "Apr 7, 2024", audioUrl: "https://media.pleros.org/library/061-the-nature-of-faith.mp3" },
  { sn: 62, title: "Faith for Healing - Apr. 12, 2024", series: "The New Creation", date: "Apr 12, 2024", audioUrl: "https://media.pleros.org/library/062-faith-for-healing.mp3" },
  { sn: 63, title: "Faith for Material Pursuits - Apr. 14, 2024", series: "The New Creation", date: "Apr 14, 2024", audioUrl: "https://media.pleros.org/library/063-faith-for-material-pursuits.mp3" },
  { sn: 64, title: "Faith for Right Living - Apr. 19, 2024", series: "The New Creation", date: "Apr 19, 2024", audioUrl: "https://media.pleros.org/library/064-faith-for-right-living.mp3" },
  { sn: 65, title: "Concerning Habits and Addictions - Apr. 21, 2024", series: "The New Creation", date: "Apr 21, 2024", audioUrl: "https://media.pleros.org/library/065-concerning-habits-and-addictions.mp3" },
  { sn: 66, title: "Dealing with Habits and Addictions - Apr. 28, 2024", series: "The New Creation", date: "Apr 28, 2024", audioUrl: "https://media.pleros.org/library/066-dealing-with-habits-and-addictions.mp3" },
  { sn: 67, title: "Living Out the Life of Purpose - May 3, 2024", series: "The New Creation", date: "May 3, 2024", audioUrl: "https://media.pleros.org/library/067-living-out-the-life-of-purpose.mp3" },
  { sn: 68, title: "The Goodness of God - May 5, 2024", series: "The New Creation", date: "May 5, 2024", audioUrl: "https://media.pleros.org/library/068-the-goodness-of-god.mp3" },
  { sn: 69, title: "The Wrath of God - May 10, 2024", series: "The New Creation", date: "May 10, 2024", audioUrl: "https://media.pleros.org/library/069-the-wrath-of-god.mp3" },
  { sn: 70, title: "The Truth on Morality - May 12, 2024", series: "The New Creation", date: "May 12, 2024", audioUrl: "https://media.pleros.org/library/070-the-truth-on-morality.mp3" },
  { sn: 71, title: "Concerning Satan and Demons (Part 1) - May 17, 2024", series: "The New Creation", date: "May 17, 2024", audioUrl: "https://media.pleros.org/library/071-concerning-satan-and-demons-part-1.mp3" },
  { sn: 72, title: "Concerning Satan and Demons (Part 2) - May 19, 2024", series: "The New Creation", date: "May 19, 2024", audioUrl: "https://media.pleros.org/library/072-concerning-satan-and-demons-part-2.mp3" },
  { sn: 73, title: "Concerning Curses - May 24, 2024", series: "The New Creation", date: "May 24, 2024", audioUrl: "https://media.pleros.org/library/073-concerning-curses.mp3" },
  { sn: 74, title: "Concerning Dreams and Interpretation - May 26, 2024", series: "The New Creation", date: "May 26, 2024", audioUrl: "https://media.pleros.org/library/074-concerning-dreams-and-interpretation.mp3" },
  { sn: 75, title: "Material Pursuit in God's Purpose - Jun. 7, 2024", series: "The New Creation", date: "Jun 7, 2024", audioUrl: "https://media.pleros.org/library/075-material-pursuit-in-gods-purpose.mp3" },
  { sn: 76, title: "Taking Your Place in God's Purpose - Jun. 9, 2024", series: "The New Creation", date: "Jun 9, 2024", audioUrl: "https://media.pleros.org/library/076-taking-your-place-in-gods-purpose.mp3" },
  { sn: 77, title: "Faithfulness & Loyalty - Jun. 21, 2024", series: "The New Creation", date: "Jun 21, 2024", audioUrl: "https://media.pleros.org/library/077-faithfulness-and-loyalty.mp3" },
  { sn: 78, title: "There is Now No Condemnation - Jun. 30, 2024", series: "The New Creation", date: "Jun 30, 2024", audioUrl: "https://media.pleros.org/library/078-there-is-now-no-condemnation.mp3" },
  { sn: 79, title: "What is Baptism of the Holy Ghost - Jun. 30, 2024", series: "The New Creation", date: "Jun 30, 2024", audioUrl: "https://media.pleros.org/library/079-what-is-baptism-of-the-holy-ghost.mp3" },
  { sn: 80, title: "The Unpardonable Sin - Jul. 5, 2024", series: "The New Creation", date: "Jul 5, 2024", audioUrl: "https://media.pleros.org/library/080-the-unpardonable-sin.mp3" },
  { sn: 81, title: "The Authority of the Scriptures - 7 Jul, 2024", series: "The New Creation", date: "Jul 7, 2024", audioUrl: "https://media.pleros.org/library/081-the-authority-of-the-scriptures.mp3" },
  { sn: 82, title: "Growing into Christ (Part1) - 11 Jul, 2024", series: "The New Creation", date: "Jul 11, 2024", audioUrl: "https://media.pleros.org/library/082-growing-into-christ-part1.mp3" },
  { sn: 83, title: "The Bible's Process of Interpretation - 12 Jul, 2024", series: "The New Creation", date: "Jul 12, 2024", audioUrl: "https://media.pleros.org/library/083-the-bibles-process-of-interpretation.mp3" },
  { sn: 84, title: "The Doctrine of the Bible - 14 Jul, 2024", series: "The New Creation", date: "Jul 14, 2024", audioUrl: "https://media.pleros.org/library/084-the-doctrine-of-the-bible.mp3" },
  { sn: 85, title: "The Unity of the Spirit (Part 1) - 19 Jul, 2024", series: "The New Creation", date: "Jul 19, 2024", audioUrl: "https://media.pleros.org/library/085-the-unity-of-the-spirit-part-1.mp3" },
  // ── Prayer & Devotion ───────────────────────────────────────────────────────
  { sn: 86, title: "The Unity of the Spirit (Part 2) - 21 Jul, 2024", series: "Prayer & Devotion", date: "Jul 21, 2024", audioUrl: "https://media.pleros.org/library/086-the-unity-of-the-spirit-part-2.mp3" },
  { sn: 87, title: "Truth on Tongues - 21 Jul, 2024", series: "Prayer & Devotion", date: "Jul 21, 2024", audioUrl: "https://media.pleros.org/library/087-truth-on-tongues.mp3" },
  { sn: 88, title: "Finding out who you are - 28 Jul, 2024", series: "Prayer & Devotion", date: "Jul 28, 2024", audioUrl: "https://media.pleros.org/library/088-finding-out-who-you-are.mp3" },
  { sn: 89, title: "Growing into Christ (part 2) - 28 Jul, 2024", series: "Prayer & Devotion", date: "Jul 28, 2024", audioUrl: "https://media.pleros.org/library/089-growing-into-christ-part-2.mp3" },
  { sn: 90, title: "Responding to God's Purpose - 4 Aug, 2024", series: "Prayer & Devotion", date: "Aug 4, 2024", audioUrl: "https://media.pleros.org/library/090-responding-to-gods-purpose.mp3" },
  { sn: 91, title: "Decisions - Directing your life rightly (Part 1) - 7 Aug, 2024", series: "Prayer & Devotion", date: "Aug 7, 2024", audioUrl: "https://media.pleros.org/library/091-decisions-directing-your-life-rightly-part-1.mp3" },
  { sn: 92, title: "Decisions - Directing your life rightly (Part 2) - 11 Aug, 2024", series: "Prayer & Devotion", date: "Aug 11, 2024", audioUrl: "https://media.pleros.org/library/092-decisions-directing-your-life-rightly-part-2.mp3" },
  { sn: 93, title: "Growth - How it happens - 13 Aug, 2024", series: "Prayer & Devotion", date: "Aug 13, 2024", audioUrl: "https://media.pleros.org/library/093-growth-how-it-happens.mp3" },
  { sn: 94, title: "Increase in God's Purpose - 18 Aug, 2024", series: "Prayer & Devotion", date: "Aug 18, 2024", audioUrl: "https://media.pleros.org/library/094-increase-in-gods-purpose.mp3" },
  { sn: 95, title: "Building by Prayer (Part 1) - 23 Aug, 2024", series: "Prayer & Devotion", date: "Aug 23, 2024", audioUrl: "https://media.pleros.org/library/095-building-by-prayer-part-1.mp3" },
  { sn: 96, title: "Building by Prayer (Part 2) - 25 Aug, 2024", series: "Prayer & Devotion", date: "Aug 25, 2024", audioUrl: "https://media.pleros.org/library/096-building-by-prayer-part-2.mp3" },
  { sn: 97, title: "Purpose Driven - 1 Sept, 2024", series: "Prayer & Devotion", date: "Sep 1, 2024", audioUrl: "https://media.pleros.org/library/097-purpose-driven.mp3" },
  { sn: 98, title: "What the Church Should Do to You - 4 Sept, 2024", series: "Prayer & Devotion", date: "Sep 4, 2024", audioUrl: "https://media.pleros.org/library/098-what-the-church-should-do-to-you.mp3" },
  { sn: 99, title: "How to Fulfil God's Purpose - 9 Sep, 2024", series: "Prayer & Devotion", date: "Sep 9, 2024", audioUrl: "https://media.pleros.org/library/099-how-to-fulfil-gods-purpose.mp3" },
  { sn: 100, title: "How Prayer is - 13 Sep, 2024", series: "Prayer & Devotion", date: "Sep 13, 2024", audioUrl: "https://media.pleros.org/library/100-how-prayer-is.mp3" },
  { sn: 101, title: "Discipline - The Foundation of the Pursuit of Purpose - 15 Sep, 2024", series: "Prayer & Devotion", date: "Sep 15, 2024", audioUrl: "https://media.pleros.org/library/101-discipline-the-foundation-of-the-pursuit-of-purpose.mp3" },
  { sn: 102, title: "Building the Persuasion of your Identity (Part 1) - 21 Sep, 2024", series: "Prayer & Devotion", date: "Sep 21, 2024", audioUrl: "https://media.pleros.org/library/102-building-the-persuasion-of-your-identity-part-1.mp3" },
  { sn: 103, title: "Building the Character of Righteousness - 22 Sep, 2024", series: "Prayer & Devotion", date: "Sep 22, 2024", audioUrl: "https://media.pleros.org/library/103-building-the-character-of-righteousness.mp3" },
  { sn: 104, title: "The Case for Tongues - 22 Sep, 2024", series: "Prayer & Devotion", date: "Sep 22, 2024", audioUrl: "https://media.pleros.org/library/104-the-case-for-tongues.mp3" },
  { sn: 105, title: "Building the Character of Love - 26 Sep, 2024", series: "Prayer & Devotion", date: "Sep 26, 2024", audioUrl: "https://media.pleros.org/library/105-building-the-character-of-love.mp3" },
  { sn: 106, title: "Building the Persuasion of your Identity (Part 2) - 19 Sep, 2024", series: "Prayer & Devotion", date: "Sep 19, 2024", audioUrl: "https://media.pleros.org/library/106-building-the-persuasion-of-your-identity-part-2.mp3" },
  { sn: 107, title: "Building out your Inheritance in God's Purpose - 29 Sep, 2024", series: "Prayer & Devotion", date: "Sep 29, 2024", audioUrl: "https://media.pleros.org/library/107-building-out-your-inheritance-in-gods-purpose.mp3" },
  { sn: 108, title: "Standing in your Calling - 4 Oct, 2024", series: "Prayer & Devotion", date: "Oct 4, 2024", audioUrl: "https://media.pleros.org/library/108-standing-in-your-calling.mp3" },
  { sn: 109, title: "Boldness – The Basis, Persona and Walk - 13 Oct, 2024", series: "Prayer & Devotion", date: "Oct 13, 2024", audioUrl: "https://media.pleros.org/library/109-boldness-the-basis-persona-and-walk.mp3" },
  { sn: 110, title: "Utterance - Building Effectiveness in Ministry - 6 Oct, 2024", series: "Prayer & Devotion", date: "Oct 6, 2024", audioUrl: "https://media.pleros.org/library/110-utterance-building-effectiveness-in-ministry.mp3" },
  // ── Purpose ─────────────────────────────────────────────────────────────────
  { sn: 111, title: "Developing Mastery in the Gifts of the Spirit - Oct 11, 2024", series: "Purpose", date: "Oct 11, 2024", audioUrl: "https://media.pleros.org/library/111-developing-mastery-in-the-gifts-of-the-spirit.mp3" },
  { sn: 112, title: "Being Strong in Ministry Grace - 13 Oct, 2024", series: "Purpose", date: "Oct 13, 2024", audioUrl: "https://media.pleros.org/library/112-being-strong-in-ministry-grace.mp3" },
  { sn: 114, title: "Supply and Demand in God's Purpose - 20 Oct, 2024", series: "Purpose", date: "Oct 20, 2024", audioUrl: "https://media.pleros.org/library/114-supply-and-demand-in-gods-purpose.mp3" },
  { sn: 115, title: "Righteous Training - 23 Oct, 2024", series: "Purpose", date: "Oct 23, 2024", audioUrl: "https://media.pleros.org/library/115-righteous-training.mp3" },
  { sn: 116, title: "The Worry-Free Life of Faith - 27 Oct, 2024", series: "Purpose", date: "Oct 27, 2024", audioUrl: "https://media.pleros.org/library/116-the-worry-free-life-of-faith.mp3" },
  { sn: 117, title: "Navigating the Supernatural in the Natural World - 8 Nov, 2024", series: "Purpose", date: "Nov 8, 2024", audioUrl: "https://media.pleros.org/library/117-navigating-the-supernatural-in-the-natural-world.mp3" },
  { sn: 118, title: "Navigating the Supernatural in its Own World (Part 1) - 10 Nov, 2024", series: "Purpose", date: "Nov 10, 2024", audioUrl: "https://media.pleros.org/library/118-navigating-the-supernatural-in-its-own-world-part-1.mp3" },
  { sn: 119, title: "Navigating the Supernatural in its Own World (Part 2) - 15 Nov, 2024", series: "Purpose", date: "Nov 15, 2024", audioUrl: "https://media.pleros.org/library/119-navigating-the-supernatural-in-its-own-world-part-2.mp3" },
  { sn: 120, title: "Navigating the Supernatural in its Own World (Part 3) - 17 Nov, 2024", series: "Purpose", date: "Nov 17, 2024", audioUrl: "https://media.pleros.org/library/120-navigating-the-supernatural-in-its-own-world-part-3.mp3" },
  { sn: 121, title: "Navigating the Supernatural in its Own World (Part 4) - 20 Nov, 2024", series: "Purpose", date: "Nov 20, 2024", audioUrl: "https://media.pleros.org/library/121-navigating-the-supernatural-in-its-own-world-part-4.mp3" },
  { sn: 122, title: "Navigating the Supernatural in its Own World (Part 5) - 24 Nov, 2024", series: "Purpose", date: "Nov 24, 2024", audioUrl: "https://media.pleros.org/library/122-navigating-the-supernatural-in-its-own-world-part-5.mp3" },
  { sn: 123, title: "Navigations in Supplications (Part 1) - 6 Dec, 2024", series: "Purpose", date: "Dec 6, 2024", audioUrl: "https://media.pleros.org/library/123-navigations-in-supplications-part-1.mp3" },
  { sn: 124, title: "Navigations in Supplications (Part 2) - 8 Dec, 2024", series: "Purpose", date: "Dec 8, 2024", audioUrl: "https://media.pleros.org/library/124-navigations-in-supplications-part-2.mp3" },
  { sn: 125, title: "Navigations in Supplications (Part 3) - 9 Dec, 2024", series: "Purpose", date: "Dec 9, 2024", audioUrl: "https://media.pleros.org/library/125-navigations-in-supplications-part-3.mp3" },
  { sn: 126, title: "Redeeming the Time - 5 Jan, 2025", series: "Purpose", date: "Jan 5, 2025", audioUrl: "https://media.pleros.org/library/126-redeeming-the-time.mp3" },
  { sn: 127, title: "Honouring the Work of Redemption - 10 Jan, 2025", series: "Purpose", date: "Jan 10, 2025", audioUrl: "https://media.pleros.org/library/127-honouring-the-work-of-redemption.mp3" },
  { sn: 128, title: "Going for the Prize", series: "Purpose", date: "Jan 12, 2025", audioUrl: "https://media.pleros.org/library/128-going-for-the-prize.mp3" },
  { sn: 129, title: "Pleasing Christ", series: "Purpose", date: "Jan 17, 2025", audioUrl: "https://media.pleros.org/library/129-pleasing-christ.mp3" },
  { sn: 130, title: "Preparing for His Will", series: "Purpose", date: "Jan 19, 2025", audioUrl: "https://media.pleros.org/library/130-preparing-for-his-will.mp3" },
  { sn: 131, title: "True Consecration", series: "Purpose", date: "Jan 31, 2025", audioUrl: "https://media.pleros.org/library/131-true-consecration.mp3" },
  { sn: 132, title: "Progress of Faith", series: "Purpose", date: "Feb 7, 2025", audioUrl: "https://media.pleros.org/library/132-progress-of-faith.mp3" },
  { sn: 134, title: "Devotion - Empowerment of Purpose", series: "Purpose", date: "Feb 9, 2025", audioUrl: "https://media.pleros.org/library/134-devotion-empowerment-of-purpose.mp3" },
  { sn: 136, title: "Drive - The Force of Progress", series: "Purpose", date: "Feb 14, 2025", audioUrl: "https://media.pleros.org/library/136-drive-the-force-of-progress.mp3" },
  { sn: 137, title: "The Spirit Filled Life (Part 1)", series: "Purpose", date: "Feb 16, 2025", audioUrl: "https://media.pleros.org/library/137-the-spirit-filled-life-part-1.mp3" },
  { sn: 138, title: "The Spirit Filled Life (Part 2)", series: "Purpose", date: "Feb 23, 2025", audioUrl: "https://media.pleros.org/library/138-the-spirit-filled-life-part-2.mp3" },
  { sn: 141, title: "Partakers of the Divine Nature", series: "Purpose", date: "Mar 7, 2025", audioUrl: "https://media.pleros.org/library/141-partakers-of-the-divine-nature.mp3" },
  { sn: 142, title: "The Spirit Filled Life (Part 3)", series: "Purpose", date: "Mar 9, 2025", audioUrl: "https://media.pleros.org/library/142-the-spirit-filled-life-part-3.mp3" },
  // ── Redemption ──────────────────────────────────────────────────────────────
  { sn: 143, title: "Possibiliteis of the Divine Nature", series: "Redemption", date: "Mar 14, 2025", audioUrl: "https://media.pleros.org/library/143-possibiliteis-of-the-divine-nature.mp3" },
  { sn: 144, title: "The Spirit Filled Life (Part 4)", series: "Redemption", date: "Mar 16, 2025", audioUrl: "https://media.pleros.org/library/144-the-spirit-filled-life-part-4.mp3" },
  { sn: 145, title: "Realities of the Divine Nature", series: "Redemption", date: "Mar 21, 2025", audioUrl: "https://media.pleros.org/library/145-realities-of-the-divine-nature.mp3" },
  { sn: 146, title: "The Spirit Filled Life (Part 5)", series: "Redemption", date: "Mar 23, 2025", audioUrl: "https://media.pleros.org/library/146-the-spirit-filled-life-part-5.mp3" },
  { sn: 147, title: "The Word of Truth", series: "Redemption", date: "Apr 5, 2025", audioUrl: "https://media.pleros.org/library/147-the-word-of-truth.mp3" },
  { sn: 148, title: "What to do with the Divine Nature (Part 1)", series: "Redemption", date: "Apr 11, 2025", audioUrl: "https://media.pleros.org/library/148-what-to-do-with-the-divine-nature-part-1.mp3" },
  { sn: 149, title: "Having a God Conscience", series: "Redemption", date: "Apr 13, 2025", audioUrl: "https://media.pleros.org/library/149-having-a-god-conscience.mp3" },
  { sn: 150, title: "What to do with the Divine Nature (Part 2)", series: "Redemption", date: "May 2, 2025", audioUrl: "https://media.pleros.org/library/150-what-to-do-with-the-divine-nature-part-2.mp3" },
  { sn: 151, title: "What to do with the Divine Nature (Part 3)", series: "Redemption", date: "May 4, 2025", audioUrl: "https://media.pleros.org/library/151-what-to-do-with-the-divine-nature-part-3.mp3" },
  { sn: 152, title: "Faith - Response to Divine Nature", series: "Redemption", date: "May 9, 2025", audioUrl: "https://media.pleros.org/library/152-faith-response-to-divine-nature.mp3" },
  { sn: 153, title: "What to do with the Divine Nature (Part 4)", series: "Redemption", date: "May 11, 2025", audioUrl: "https://media.pleros.org/library/153-what-to-do-with-the-divine-nature-part-4.mp3" },
  { sn: 154, title: "What to do with the Divine Nature (Part 5)", series: "Redemption", date: "May 16, 2025", audioUrl: "https://media.pleros.org/library/154-what-to-do-with-the-divine-nature-part-5.mp3" },
  { sn: 155, title: "Hidden Man- Dynamics of the Mind - 2 Jul, 2025", series: "Redemption", date: "Jul 2, 2025", audioUrl: "https://media.pleros.org/library/155-hidden-man-dynamics-of-the-mind.mp3" },
  // ── The Church & Supernatural ───────────────────────────────────────────────
  { sn: 156, title: "Faith for Purpose", series: "The Church & Supernatural", date: "May 21, 2025", audioUrl: "https://media.pleros.org/library/156-faith-for-purpose.mp3" },
  { sn: 157, title: "Introduction to the Hidden Man - 8 Jun, 2025", series: "The Church & Supernatural", date: "Jun 8, 2025", audioUrl: "https://media.pleros.org/library/157-introduction-to-the-hidden-man.mp3" },
  { sn: 158, title: "The Hidden Man as Spirit - 19 Jun, 2025", series: "The Church & Supernatural", date: "Jun 19, 2025", audioUrl: "https://media.pleros.org/library/158-the-hidden-man-as-spirit.mp3" },
  { sn: 159, title: "Hidden Man as Consciousness Bank (Part 1) - 22 Jun, 2025", series: "The Church & Supernatural", date: "Jun 22, 2025", audioUrl: "https://media.pleros.org/library/159-hidden-man-as-consciousness-bank-part-1.mp3" },
  { sn: 160, title: "Hidden Man as Consciousness Bank (Part 2) - 29 Jun, 2025", series: "The Church & Supernatural", date: "Jun 29, 2025", audioUrl: "https://media.pleros.org/library/160-hidden-man-as-consciousness-bank-part-2.mp3" },
  { sn: 161, title: "Hidden Man as Soul - 1 Jul, 2025", series: "The Church & Supernatural", date: "Jul 1, 2025", audioUrl: "https://media.pleros.org/library/161-hidden-man-as-soul.mp3" },
  { sn: 162, title: "Hidden Man- Dynamics of the Mind - 2 Jul, 2025", series: "The Church & Supernatural", date: "Jul 2, 2025", audioUrl: "https://media.pleros.org/library/162-hidden-man-dynamics-of-the-mind.mp3" },
  { sn: 163, title: "Two Kind of Faith (Part 1)", series: "The Church & Supernatural", date: "Jul 11, 2025", audioUrl: "https://media.pleros.org/library/163-two-kind-of-faith-part-1.mp3" },
  { sn: 164, title: "Two Kind of Faith (Part 2)", series: "The Church & Supernatural", date: "Jul 13, 2025", audioUrl: "https://media.pleros.org/library/164-two-kind-of-faith-part-2.mp3" },
  { sn: 165, title: "Two Kind of Faith (Part 3)", series: "The Church & Supernatural", date: "Jul 18, 2025", audioUrl: "https://media.pleros.org/library/165-two-kind-of-faith-part-3.mp3" },
  { sn: 166, title: "Faith for Natural Life", series: "The Church & Supernatural", date: "Jul 20, 2025", audioUrl: "https://media.pleros.org/library/166-faith-for-natural-life.mp3" },
  { sn: 167, title: "Emotion os Faith", series: "The Church & Supernatural", date: "Jul 25, 2025", audioUrl: "https://media.pleros.org/library/167-emotion-os-faith.mp3" },
  { sn: 168, title: "Faith for the Supernatural", series: "The Church & Supernatural", date: "Aug 3, 2025", audioUrl: "https://media.pleros.org/library/168-faith-for-the-supernatural.mp3" },
  { sn: 169, title: "Bearing Fruit of our Nature (Part 1)", series: "The Church & Supernatural", date: "Aug 8, 2025", audioUrl: "https://media.pleros.org/library/169-bearing-fruit-of-our-nature-part-1.mp3" },
  { sn: 170, title: "Bearing Fruit of our Nature (Part 2)", series: "The Church & Supernatural", date: "Aug 10, 2025", audioUrl: "https://media.pleros.org/library/170-bearing-fruit-of-our-nature-part-2.mp3" },
  { sn: 171, title: "Driven for His Purpose", series: "The Church & Supernatural", date: "Aug 13, 2025", audioUrl: "https://media.pleros.org/library/171-driven-for-his-purpose.mp3" },
  { sn: 172, title: "Developing the Hidden Man", series: "The Church & Supernatural", date: "Aug 24, 2025", audioUrl: "https://media.pleros.org/library/172-developing-the-hidden-man.mp3" },
  { sn: 173, title: "Drive - The Primary Force of our of Nature (Part 1)", series: "The Church & Supernatural", date: "Sep 4, 2025", audioUrl: "https://media.pleros.org/library/173-drive-the-primary-force-of-our-of-nature-part-1.mp3" },
  { sn: 174, title: "Drive - The Primary Force of our of Nature (Part 2)", series: "The Church & Supernatural", date: "Sep 7, 2025", audioUrl: "https://media.pleros.org/library/174-drive-the-primary-force-of-our-of-nature-part-2.mp3" },
  { sn: 175, title: "Drive - The Primary Force of our of Nature (Part 3)", series: "The Church & Supernatural", date: "Sep 11, 2025", audioUrl: "https://media.pleros.org/library/175-drive-the-primary-force-of-our-of-nature-part-3.mp3" },
  { sn: 176, title: "Developing Drive for Character", series: "The Church & Supernatural", date: "Sep 14, 2025", audioUrl: "https://media.pleros.org/library/176-developing-drive-for-character.mp3" },
  { sn: 177, title: "The Love Drive", series: "The Church & Supernatural", date: "Sep 18, 2025", audioUrl: "https://media.pleros.org/library/177-the-love-drive.mp3" },
  { sn: 178, title: "Developing Drive for our Assignment (Part 1)", series: "The Church & Supernatural", date: "Sep 21, 2025", audioUrl: "https://media.pleros.org/library/178-developing-drive-for-our-assignment-part-1.mp3" },
  { sn: 179, title: "Developing Drive for our Assignment (Part 2)", series: "The Church & Supernatural", date: "Sep 25, 2025", audioUrl: "https://media.pleros.org/library/179-developing-drive-for-our-assignment-part-2.mp3" },
  { sn: 180, title: "Drive for the Supernatural (Part 1)", series: "The Church & Supernatural", date: "Sep 28, 2025", audioUrl: "https://media.pleros.org/library/180-drive-for-the-supernatural-part-1.mp3" },
  { sn: 181, title: "Drive for the Supernatural (Part 2)", series: "The Church & Supernatural", date: "Oct 2, 2025", audioUrl: "https://media.pleros.org/library/181-drive-for-the-supernatural-part-2.mp3" },
];

async function reseed() {
  console.log("Truncating teachings table…");
  await sql`TRUNCATE TABLE teachings RESTART IDENTITY`;

  console.log(`Inserting ${teachings.length} teachings…`);
  const BATCH = 50;
  for (let i = 0; i < teachings.length; i += BATCH) {
    const batch = teachings.slice(i, i + BATCH);
    const values = batch
      .map((_, j) => `($${j * 6 + 1}, $${j * 6 + 2}, $${j * 6 + 3}, $${j * 6 + 4}, $${j * 6 + 5}, $${j * 6 + 6})`)
      .join(", ");
    const params = batch.flatMap((r) => [r.sn, r.title.trim(), r.series.trim(), r.date, r.audioUrl, ""]);
    await sql.query(
      `INSERT INTO teachings (sn, title, series, date, audio_url, file_key) VALUES ${values}`,
      params,
    );
    console.log(`  Inserted rows ${i + 1}–${Math.min(i + BATCH, teachings.length)}`);
  }

  const count = await sql`SELECT COUNT(*) FROM teachings`;
  console.log(`Done. Total teachings in DB: ${count[0].count}`);
}

reseed().catch((err) => {
  console.error(err);
  process.exit(1);
});
