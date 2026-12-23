=== meta
kind = User manual
for = For teachers and students
version = Version
date = December 2026
contents = Contents
page = Page
=== install
# Installation {#-}
You need a computer with Windows 7, 8, 10 or 11 (32-bit or 64-bit) and about {SPACE} of free disk space. Administrator rights are not needed.
1. Open **{FILE}-Setup-{V}.exe**.
2. A small window asks for the language of the installer: English, 中文 or Русский. Choose one and press **OK**.
3. Choose whether the program is only for you or for everyone who uses the computer, then the folder. The suggested values are right in most cases.
4. On the page **Program language**, choose the language of the program: English, 中文, Русский or **Custom language**. The button **language-main.txt...** works only when **Custom language** is selected. With it you choose your own translated file (see the next chapter). The line under the list then shows the name of the language and the file.
5. Press **Install**. When the installation is finished, the program starts in the language you chose. Even its first window is in this language.
![The page "Program language" in the installer](inst|62)
> Windows may show "Windows protected your PC" or "unknown publisher", because the installer has no paid signature. Choose **More info**, then **Run anyway**.
**Update from an older version:** close the program and open the new installer. Your data stays. The language page already shows the language that the program uses now, also a custom language. Simply press **Install**.
**Installation without questions** (for IT departments): `{FILE}-Setup-{V}.exe /S /APPLANG=zh` installs in Chinese; `/APPLANG=en` or `ru` work the same way. `/S /LANGFILE=C:\folder\language-main.txt` uses a translated file.
**Remove the program:** use "Apps" (Windows 7: "Programs and Features") in the Windows settings. Your data stays in the folder {DATA}. Delete this folder yourself if you no longer need it.
## Use without installation
The file **{FILE}-{V}-Portable.zip** contains the program ready to run, for example from a USB stick or on a computer where nothing may be installed. No administrator rights are needed.
1. Unpack the ZIP file completely (right-click it, **Extract All**). The program does not run from inside the ZIP file.
2. In the unpacked folder, open **language-main.txt** in Notepad and translate it into your language (see the next chapter). At least the first line must be changed, for example `language = Español`. English, Chinese and Russian are built in and cannot be used as the name here. Lines that you leave untranslated appear in English.
3. Save the file and double-click **{NAME}.exe**. The program starts in your language.
> If language-main.txt is not translated yet, the program shows a warning in English, Chinese and Russian and closes.
To translate more lines later, change language-main.txt, save it and start the program again. The built-in languages can still be chosen in Settings. Your data is kept in the folder {DATA}, as with the installed program. To remove the copy, delete its folder.
=== window
# The window {#*}
![The window of the program](home)
- **Top bar, left:** the name of the program and of the room that is open.
- **Sun or moon button:** changes the view between **Classic** (sun) and **Modern** (moon) with one click. The program remembers your choice.
- **Note button:** turns your background music on or off. A line through it means that the music is off or that you have not added music yet.
- **Loudspeaker button:** turns the sound effects on or off.
- **Settings** and **Help** (key F1). The help shows the chapter about the room that is open. Type a word into the field at the top of the help to find every chapter that contains it.
- {MENU}
- **Tooltips:** rest the mouse on any button, slider or field for a moment. A small note explains what it does, often with its key. Tooltips always use the language of the program.
- **F11** shows the window on the whole screen, **Esc** closes a small window.
=== language
# Languages
English, Chinese and Russian are ready to use. You can add any other language yourself, before the installation or later. No programming is needed. When you change the language, everything changes at once: menus, messages, tooltips, the help and the name of the program in the window title and on the Windows taskbar.
## Add a language before the installation
1. Next to the installer you find the file **language-main.txt**. Open it in Notepad.
2. In the first line, replace "English" with the name of your language, for example `language = Français`.
3. In the second line, write its two-letter code, for example `language.code = fr`.
4. Translate the text after each = sign. Do not change the word before the = sign. Keep words in braces such as `{n}` and the sign `\n`, which means a new line. The lines that begin with `help.` are the chapters of the help; the lines that begin with `tip.` are the tooltips.
5. Save the file (Notepad: File, Save; the encoding UTF-8 is best). Keep it next to the installer and start the installer. It finds the translated file by itself and already selects **Custom language**. If the file is in another folder, select **Custom language** and press **language-main.txt...**.
Lines that you do not translate appear in English, so you can start with a part of the file and continue later. A language that you add before the installation, or in the copy without installation, stands first in every list of languages.
## Change or add a language later
Open **Settings** at the top right.
- Press the name of a language to change to it at once.
- **Save language file** saves the present texts as a file for translation or correction.
- **Load language file** takes a translated file into the program. The program tells you how many texts are translated and which lines have a mistake, for example a missing `{n}`.
- **Remove this language** appears for languages that you added.
=== settings
# Appearance and sound
![Settings](settings|80)
## Appearance
**Classic** looks like a concert hall with walnut, brass and ivory. **Modern** has dark glass, brushed metal and light. Change it in Settings or with the sun and moon button at the top.
Each view moves in its own way. In **Classic**, a room appears softly like a stage after the curtain, its panels rise one after another, and small windows slide up like a sheet of paper. In **Modern**, a room slides in from the side of the key you pressed, its panels spring into place, the pressed key lights up, and small windows spring open. Changing the view also has a short transition.
{STAGE} Each of the three programs has its own instrument, so they are easy to tell apart.
{MOTES} rise slowly over the window like dust in stage light, and a soft gleam passes over it now and then. A click on a button sends out sparks, and right answers and finished pieces bring a shower of stars. The mouse pointer has its own shape: an arrow, and {POINTER} over everything you can press.
**Less movement** turns off all these movements, lights and sparks, which also helps on slow computers. Without it, the program moves even when Windows is set to show fewer animations.
## Volume and tuning
The first slider sets the volume of the program. {TUNE}
## Sound effects
Every kind of control has its own short sound. {MENUSOUND} Buttons click softly, switches and choices latch, knobs and sliders tick, small windows open and close with a soft rustle, page buttons turn a page, and the sun and moon button gives a short sweep. Right and wrong answers and finished pieces have their own sounds. Turn them on or off with the switch in Settings, or with the loudspeaker button at the top of the window. The volume has its own slider.
## Background music
The program contains no background music, so it is silent at first. To use your own:
1. Settings, **Add music files**. MP3, M4A, AAC, WAV, OGG, OPUS and FLAC are possible. You can choose several files at once.
2. Turn on **Background music** and choose the volume.
3. Click a title in the list to play it now. The pieces follow each other.
4. The note button at the top of the window turns the music on and off at any time.
{QUIET} The program keeps its own copy of the files. The cross next to a title removes only this copy, not your original file.
=== data
# Your data
- Everything stays on this computer. The program has no account and sends nothing.
- Your data is in the folder {DATA}. To open it, press Windows key + R and enter `{DATAENV}`.
- The program saves every change at once. A power cut does not damage the saved data.
- **Backup or a new computer:** close the program and copy this folder to a USB stick. On the new computer, install the program, close it, and put the folder in the same place.
=== problems
# If something does not work
| What you see | What to do |
|---|---|
| The program closes at once with a warning about language-main.txt | You use the copy without installation. Translate at least the first line of language-main.txt in the program folder, for example `language = Español`, and save the file. |
| Windows blocks the installer | Choose "More info", then "Run anyway". On a university computer, ask the IT department to allow the file. |
| The button "language-main.txt..." is grey | Select "Custom language" in the list first. |
| There is no sound | Check the volume in Settings and in Windows, and which loudspeaker Windows uses. |
| Texts are too small or too large | Make the window larger (F11), or change the display scale in the Windows settings. |
| The picture is not smooth | Turn on "Less movement" in Settings. |
| A music file is refused | Convert it to MP3. Files protected by a shop cannot be played. |
| Your language file is refused | The first line must contain the name of your language, not "English". Save the file as a plain text file. |
{PROBLEMS}
| "Something went wrong" | Restart the program. If it happens again, send the file `errors.log` from the data folder to the person who supports you. |
=== ear
name = Ear Trainer
MENU = **Harp strings at the bottom:** each string opens one room and sounds like a harp. Alt+1 to Alt+8 do the same.
MENUSOUND = The harp strings at the bottom sound like a harp.
STAGE = The foyer shows a concert harp on the stage, and the menu at the bottom is a row of harp strings.
POINTER = a tuning fork
MOTES = Small lights and notes
quiet = Music plays in the foyer and in Progress. It is silent during exercises.
a4 = The second slider sets the pitch of A4 for all sounds, from 415 Hz (Baroque pitch) to 446 Hz.
problems = | Small differences in Tuning cannot be heard | Use good headphones. Laptop loudspeakers are too weak for this. | ¶ | The exam stopped | You opened another room during the exam. Start it again from Progress. |
---
# What the program does for you
Ear Trainer is a personal ear-training tutor for music students at university level. It trains intervals, chords, scales, four-part harmony, melodic and rhythmic dictation and fine tuning, and it adapts to every student.
**Why use it**
- **Practice that fits you.** The program notices what you already hear well and what you still confuse, and gives you more of what you need. No time is lost on questions that are too easy or too hard.
- **Never the same exercise twice.** Every melody and chord progression is newly written, so you train your ear, not your memory. The progressions follow the rules of four-part writing that you learn in harmony class.
- **Knowledge that lasts.** Skills that you have not practised for some days come back on their own, before you forget them.
- **Progress you can see.** The Foyer shows your mastery of every skill, your questions today and how many days in a row you practised.
- **A little every day is enough.** The daily goal is 40 questions.
- **For teachers:** every student gets an individual practice plan without extra work for you, and the exam in Progress shows where a student stands.
**Who it is for:** students who prepare for ear-training classes and exams, and teachers who want their students to practise well between lessons.
<<install>>
<<language>>
<<window>>
# First steps {#home}
1. At the first start, enter your name and press **Add**. Every student on this computer has separate results. To change the student, press the name at the top; there you can also add or delete students.
2. The **Foyer** shows how many questions you answered today (the goal is 40), how many days in a row you practised, and your mastery of every skill. The button **Practise: …** opens the weakest skill.
3. The harp strings at the bottom open the rooms. Alt+1 to Alt+8 do the same.
4. Answer with the mouse or the keyboard. Space plays a question again, the keys 1 to 9 answer, Enter goes on.
5. Points and a rank (from Listener to Maestro) appear at the top. Every right answer gives points, and a series of right answers gives more.
# The rooms
## Intervals, Chords, Scales {#iv,ch,md}
The three rooms work the same way.
1. **Level** on the left: each level adds new answers (see the table below).
2. **Playing**: up, down, together, or mixed (intervals and scales); together, broken or both (chords).
3. **Sound**: piano, violin, cello, flute, clarinet, guitar, choir or strings.
4. Press the round play button or Space. Listen, then choose the answer with the mouse or the keys 1 to 9.
5. The program says whether you were right and shows the notes on the staff. Now press any other answer to hear it on the same note and compare. Press **Next** or Enter.
![Intervals](iv)
| Room | Levels |
|---|---|
| Intervals | 1 seconds, thirds and perfect intervals; 2 all intervals within an octave; 3 compound intervals up to the thirteenth |
| Chords | 1 triads; 2 inversions of triads; 3 seventh chords; 4 inversions of seventh chords; 5 extended and altered chords |
| Scales | 1 major and the three minors; 2 church modes; 3 pentatonic and symmetrical scales; 4 altered and harmonic scales |
On the right, **This session** counts your answers and **In a row** your series of right answers. **Your ear now** shows your mastery of this level and the answers you find most difficult, with the estimated chance of a right answer.
## Harmony {#hm}
You hear a new four-part progression, written by the program by the rules of voice leading.
1. Choose the task: **Chords** (name every chord) or **Modulation** (name the new key).
2. Choose major or minor, the level and the number of chords (4, 5, 6 or 8). The levels: 1 primary chords and the submediant; 2 supertonic and sixth chords; 3 seventh chords and the cadential six-four; 4 secondary dominants; 5 Neapolitan chord, augmented sixths and mixture.
3. Press play. The first chord is given. Click the Roman numerals in order. A wrong one is removed with Backspace, or by clicking its place.
4. **Bass only** plays the lowest voice, which often shows the inversion. Clicking a place in the row plays this chord alone.
5. **Check** shows the score and the full progression on a grand staff. Wrong places are red.
In the task **Modulation** you hear a passage that leaves the key. Choose the degree of the new key, then press **Check**.
![Harmony](hm)
## Dictation {#dc}
You hear the tonic chord, one bar of clicks and then the melody.
1. Choose **Melody** or **Rhythm**, the level, major or minor, the clef, the number of bars and the tempo. Level 5 adds sixteenths, syncopation and chromatic notes.
2. Press play. Listen as often as you need; the number of playings is shown (**Heard**).
3. Choose the length of the next note with the note buttons (keys 1 to 5, full stop for a dotted note).
4. Write the note: click on the staff, click a key of the piano below, or press a letter C to B. The program chooses the octave that is nearest to the last note. The key you click goes down and glows for a moment, and you hear the note.
5. ♭ and ♯ (keys minus and plus) change the last note by a semitone, the arrows (arrow keys) move it by a step, Ctrl and an arrow by an octave. **Undo** (Backspace) removes it.
6. **Play mine** plays what you wrote. **Check** marks wrong notes red and shows the melody under yours, with a percentage for pitch and one for rhythm.
In the task **Rhythm** all notes have the same pitch; only the lengths count.
![Dictation](dc)
## Tuning {#tn}
Decide whether a note is too low or too high, down to a few cents.
- **Two notes: which is higher?** compares two single notes.
- **Pure fifth, major third, fourth, minor third, major sixth:** you hear an interval in which the upper note is out of tune. **Hear it pure** plays it in perfect tune to compare. String, wind and choir players need exactly these intervals.
After every answer the needle shows the true difference. The program makes the next question harder after right answers and easier after a mistake. After about 25 answers it shows **the smallest difference you hear** in cents. Trained musicians often reach 5 to 10 cents, very good ones less.
## Progress and exam {#pr}
- **The harp:** every string is one skill (intervals, chords, scales, harmony, dictation, tuning). The higher the ball, the better the mastery.
- **The last 14 days:** questions per day and right answers.
- **Most often confused:** pairs of answers that you mix up, for example minor sixth and major sixth.
- **New exam:** choose the parts and the number of questions (10 to 40), then **Start exam**. The present level of every room is used. Answers are shown only at the end, and the settings cannot be changed during the exam. **Stop exam** at the top ends it without a result.
- After the exam the result appears with every mistake. **Save as PDF** makes a report for your teacher. Older exams are listed and can be opened again.
![Progress](pr)
# AI features {#ai}
Ear Trainer has a built-in AI tutor. You do not need to set anything up: it starts to learn about you with your first answer. What it learns stays on this computer, in your own profile.
## It learns how you hear
After every answer the tutor updates its picture of your ear: which intervals, chords and progressions you recognise reliably and which you still mix up. One answer also teaches it something about similar questions. If you miss a descending minor sixth, for example, it pays more attention to other descending intervals as well.
## It chooses your next question
The tutor picks questions that you will probably answer correctly about three times out of four. That is the level where people learn best: hard enough to make progress, easy enough to stay motivated. Questions that you often confuse come more often, and the same question is not repeated at once.
## It reminds you before you forget
When you have not practised something for a few days, the tutor brings it back, so that what you have learnt stays fresh.
## It shows you where you stand
- **Your ear now**, in every exercise room, shows your mastery of the level.
- The **Foyer** shows your mastery of every skill.
- **Practise: …** in the Foyer opens the skill that needs work most.
## It measures your pitch hearing
The Tuning room finds the smallest difference in pitch that you can still hear, as one number in cents. The smaller the number, the finer your ear. Repeat the test now and then to see your progress.
## It writes new music for every question
Melodies and chord progressions are composed new for each question and checked against the rules of four-part writing. There is always new material, and nobody can learn the answers by heart.
## How far you can trust it
The tutor was tested with many simulated students, not yet with a real class. Its percentages are a guide for your practice, not a mark. It knows only the answers given in this program, on this computer.
<<settings>>
# Keys {#keys}
| Key | What it does |
|---|---|
| Alt+1 to Alt+8 | open a room |
| Space | play the question again |
| 1 to 9 | answer (Tuning: 1 lower, 2 higher) |
| Enter | check, next question |
| Backspace | remove the last chord or note |
| C to B | Dictation: write a note |
| 1 to 5, full stop | Dictation: sixteenth to whole note, dotted note |
| Arrow keys, Ctrl+arrow | Dictation: move the last note by a step or an octave |
| Plus and minus | Dictation: sharp and flat |
| F1, F11, Esc | help, full screen, close a window |
<<data>>
<<problems>>
=== studio
name = Practice Studio
MENU = **Piano keys at the bottom:** each key opens one room and plays a piano note. Alt+1 to Alt+8 do the same.
MENUSOUND = The piano keys at the bottom play a piano note.
STAGE = The foyer shows a grand piano, a cello and a guitar on the stage, and the menu at the bottom is a piano keyboard.
POINTER = a conductor's baton
MOTES = Small lights
quiet = Music plays in the foyer, the library and in Progress. It is silent while you play or the microphone is on.
a4 = The second slider sets the pitch of A4, from 415 Hz to 446 Hz. The coach, the tuner and all sounds use it.
problems = | The microphone is not available | Connect it and allow it: Windows settings, Privacy, Microphone, "Allow desktop apps". | ¶ | The coach hears the metronome | Use headphones or turn off the metronome. | ¶ | The coach says that the recording does not match | Check the piece, the part and the bars. Play closer to the microphone. | ¶ | Many notes are "not certain" | Reduce echo and noise, play closer to the microphone, and check that the A4 in Settings is the one you tune to. | ¶ | The orchestra comes too late | Press "Measure" in the Orchestra room with the loudspeaker on. | ¶ | The digital piano is not found | Connect it by USB before you start the program, and close other music programs. |
---
# What the program does for you
Practice Studio is a practice partner for the time between lessons. It listens while you play, tells you what went well and what to improve, and accompanies you with an orchestra that follows you.
**Why use it**
- **A teacher's ear at home.** The AI coach hears every note and shows on the score which notes were wrong, missed, early, late or out of tune. You stop practising mistakes without noticing them.
- **Clear advice instead of a long list.** The coach tells you the most useful next step: a bar to practise slowly, a tempo to try, a note that is often out of tune.
- **Play with an orchestra.** The orchestra follows your tempo and your rubato like a good accompanist, and it waits for you.
- **Everything in one place.** Pieces and studies for your instrument, new sight-reading melodies whenever you want, rooms for piano and guitar, a tuner and a metronome.
- **Progress you can see.** Your practice minutes and results are kept, so you can see your improvement week by week and show it to your teacher.
- **For teachers:** students come to the lesson with the obvious mistakes already corrected, so lesson time goes to music.
**Who it is for:** instrumental students up to university level, and teachers who want their students to practise with care between lessons.
<<install>>
<<language>>
<<window>>
# First steps {#home}
1. At the first start, enter your name and press **Add**. Every student on this computer has separate results.
2. Choose your instrument in the **Foyer**. Studies and sight-reading melodies are written for it.
3. Connect a microphone. The one in a laptop is enough for the coach. Sit about one metre away, in a quiet room.
4. Use headphones whenever the program plays while you play.
5. Windows asks once whether the program may use the microphone. Allow it.
The foyer shows your minutes of practice today (the goal is 30) and suggests the piece with the weakest last result. You can also click the instruments in the picture to open their rooms.
# The rooms
## Library {#lib}
- **Pieces:** click a title to open it. It appears on the right with the first bars. The round button plays the whole piece; your part is a little louder.
- **Parts:** in pieces with several parts, choose the one you play.
- **Add a score** opens your own music: MusicXML (.musicxml, .xml, .mxl) or MIDI (.mid) from MuseScore, Sibelius, Finale or Dorico. Repeats and transposing instruments are taken into account. **Delete** removes only the program's copy.
- **Studies:** choose scale, arpeggio or thirds, the key and major or minor, then **Create**. The study is written for the range of your instrument.
- **Sight-reading:** choose a level from 1 to 5 and press **New melody**. Every melody is new.
- **Practise with coach**, **Piano** and **Orchestra** open the piece in those rooms.
![Library](lib)
## Coach {#co}
1. On the left, choose the part, the bars (from, to, or **All**) and the tempo in percent of the written tempo.
2. **Metronome while playing** gives clicks during the whole recording. Use headphones with it.
3. Check the microphone: the bar shows the level, and below it you see the note that is heard.
4. Press the red button or Space. You hear one bar of clicks first. The notes turn blue while you play, so you see where the coach thinks you are.
5. Play. The recording stops by itself when you finish, or when you press Space.
6. After a few seconds every note is marked: green right, red wrong note (the note you played is written next to it), grey not heard, orange not certain. Arrows mark notes that came early or late, or that were too high or too low.
7. Click a note, or use the arrow keys, to see the details and to hear that moment of your recording.
8. On the right you find the result (notes, rhythm, intonation) and up to five pieces of advice. **Practise this** sets the bars and the tempo that the advice suggests. The small bar chart shows which bars had the most problems.
9. **Hear the score** plays the passage as written, **Hear my take** plays your recording, **Save** saves it as a WAV file.
![Coach](co)
> The coach hears one melody line at a time. For piano chords use the Piano room.
## Piano {#pn}
Notes fall towards the keys. Play with a digital piano (USB, MIDI), the mouse or the computer keyboard (Z to M for the lower octave, Q to P for the upper one).
- **Wait for me** stops until the right note is played. **In tempo** keeps going and measures your timing in milliseconds.
- **Left**, **Right**, **Both:** the program plays the hand that you do not practise.
- **Tempo** slows the piece down or makes it faster. **From the start** begins again.
- At the end you see a score in percent. It is saved in Progress.
![Piano](pn)
## Guitar {#gt}
1. Choose **One chord** (open chords, barre chords or sevenths) or **Progression**.
2. The chord diagram shows where to put the fingers. The round button plays the chord.
3. Strum once into the microphone. The program says whether the chord is clean, which note is missing and which one is too much.
4. In a progression it moves on after every clean chord and measures how long you need for a change.
On the right you see your success with this chord and the chords that fail most often. Click one to practise it.
![Guitar](gt)
## Orchestra {#or}
1. Open a piece with several parts. Click a player in the picture to take that part yourself.
2. Choose **Follows me** (the orchestra listens through the microphone and follows your tempo, also rubato) or **Steady tempo** (like a metronome).
3. Press **Measure** once on every computer, with the loudspeaker on. The program measures the delay between loudspeaker and microphone, so the orchestra is not late.
4. Set the starting tempo and the **Balance** of every part, or **Mute** a part.
5. Press the round button or Space and play. Bar and tempo are shown, and your part runs along below.
![Orchestra](or)
## Tools {#to}
- **Tuner:** shows the note, the deviation in cents and the frequency. The line below shows how steady your pitch is over time.
- **Metronome:** 30 to 240 beats per minute, 2 to 7 beats per bar, parts of a beat (eighths, triplets, sixteenths). **Tap tempo** (key T) takes the tempo from your taps. **Silent bars** plays some bars and leaves as many silent, to test your inner pulse.
- **Drone:** a held note with its fifth, to tune against. Choose the note with the slider.
![Tools](to)
## Progress {#pr}
The minutes of practice of the last 14 days, and a table of every piece with the number of takes, the best and the last result. Click a piece to see its curve. **Save as PDF** makes a report for your teacher.
# AI features {#ai}
Practice Studio has several AI helpers. They all work on this computer.
## The coach hears every note
Play into the microphone. The coach recognises each note you play, also on instruments with a rich sound such as the cello or the clarinet, and measures how well in tune it is.
## It follows you through the score
The coach finds where you are in the score even when you play a wrong note, leave one out or change the tempo. One mistake does not spoil the rest of the result.
## It marks every note
Every note of the score shows whether it was right, wrong, missed, early, late or out of tune. When the coach is not sure, it does not guess: the note turns orange ("not certain"), and you decide by listening. So you are not corrected wrongly.
## It tells you what to practise next
From all the notes, the coach chooses the advice that helps you most, for example:
- a bar that needs slow practice;
- rushing or dragging;
- short notes that come too early or too late;
- leaps that are not clean;
- a part that is generally too high or too low;
- one note that is often out of tune;
- when you are ready for a faster tempo, or should play slower.
## The orchestra follows you
In **Follows me** the orchestra listens and keeps up with your tempo, also when you play rubato. It never runs ahead of you: it waits for your next note, like a good accompanist.
## The guitar room checks your chords
Play a chord. The program tells you whether it is right, or which note is missing or too much.
## How far you can trust it
In a quiet room, with the microphone about one metre away:
- the coach judges about 97 of 100 notes correctly (tested with real recordings of 13 instruments);
- only about 1 right note in 100 is marked wrong by mistake;
- the orchestra is in the right place for about 9 of 10 notes;
- about 9 of 10 guitar chords are recognised at once.
In loud or echoing rooms the results are less exact. Always listen to the orange notes yourself.
<<settings>>
# Keys {#keys}
| Key | What it does |
|---|---|
| Alt+1 to Alt+8 | open a room |
| Space | Coach: record and stop. Piano: start and pause. Orchestra, Tools: start and stop |
| Left and right arrow | Coach: go through the notes |
| Z to M, Q to P | Piano: play notes |
| T | Tools: tap the tempo |
| F1, F11, Esc | help, full screen, close a window |
<<data>>
<<problems>>
=== class
name = Masterclass
MENU = **Organ stops at the bottom:** each round stop opens one part of the program and sounds a soft organ pipe. Alt+1, Alt+2 and so on do the same.
MENUSOUND = The organ stops at the bottom sound a soft organ pipe.
STAGE = Behind the pages stands a row of organ pipes with a music stand in front, and the menu at the bottom is a row of organ stops.
POINTER = a pen nib
MOTES = Small lights
quiet = Music is silent while a lesson is open.
a4 = The slider "Lesson volume" sets the volume of videos and sound recordings.
problems = | A video is refused | Convert it to MP4 with H.264, for example with the free program HandBrake. AVI, WMV and HEVC (H.265) cannot be played. | ¶ | The code of a student does not work | Export the course file again after you have added the student, and give the student the new file. | ¶ | The window is black in a video meeting | Settings, "Allow screen sharing". It ends when you sign out. | ¶ | The disk is full | Settings, "Move to another disk". |
---
# What the program does for you
Masterclass lets a teacher give video lessons to students without losing control of them. The teacher builds courses from videos, sound recordings, pictures, PDF and Word files. Students watch them on their own computer. Nobody can save, copy or print the files, not even the teacher.
**Why use it**
- **Your teaching stays yours.** Lessons are encrypted. Only the students you add can open them, only in Masterclass, and if you wish only until an end date. Screen pictures show a dark panel instead of the lesson, and the student's name moves over the video.
- **Easy for students.** One course file and one personal code. The Foyer shows where a student stopped, and one click continues there.
- **More from every lesson.** Slower or faster playback, repeating a passage from A to B, chapters, subtitles from a subtitle file and personal notes help students study a lesson in depth.
- **Find anything quickly.** The search finds every word in titles, subtitles, documents and notes.
- **See how students work.** Students give you a small result file. It shows what each student watched and which parts they played again most often.
- **Also in class.** Show lessons with a projector or in a video meeting.
**Who it is for:** teachers who share their lessons with their own students and want them protected, and the students of these teachers.
<<install>>
<<language>>
<<window>>
# For teachers
## First start {#tea}
1. Choose **Teacher** and a password with at least 8 characters, then **Create library**.
2. The program shows a **recovery key**. Press **Save as PDF** and save the file. Only then can you press **I have saved it**. Keep the PDF, or a printout of it, away from this computer.
3. Next time, enter the password and press **Sign in**. **Forgot password** sets a new password with the recovery key.
> Without the password and the recovery key nobody can open your lessons again. Nobody can restore them for you.
## Build a course {#desk}
1. **Courses**, **New course**: enter a title, the instrument and your name.
2. **Desk**: add chapters and sections. **Rename** changes a name and the description of a section, the arrows change the order, **Delete** removes the selected part with its files.
3. Select a section and press **Add files**: video, sound, pictures, PDF or Word (.docx). You can choose several files at once. The files are encrypted while they are copied; your originals stay where they are.
4. In the list of files, **Open** shows a file as the students see it. The pencil renames it, the arrow moves it up, the cross deletes it.
5. **Quiz** adds questions with up to four answers to a section. Mark the right answer and set the result needed to pass.
6. **Open in order** keeps a section closed until the previous one is finished and its quiz is passed.
![Desk](desk)
The best video format is MP4 with H.264. MOV, WebM and MKV work when the picture inside is H.264, VP8 or VP9.
## Subtitles {#subs}
1. On the Desk, press **Add subtitles** next to a video or sound file and choose a subtitle file (.srt or .vtt) in any language. Many video and subtitle programs save this kind of file.
2. The lines open for checking. Press the time in front of a line to hear it, and correct the text. **+** adds a line after it, the cross deletes it. **Use another file** replaces all lines.
3. **Approve for students**. Before this, students see nothing. **Save, keep hidden** keeps your corrections without showing them. Later the same button is called **Check subtitles** or **Subtitles approved** and opens the lines again.
4. Students see approved subtitles under the video and in the tab **Text**, and the search finds their words.
## Give the course to students {#stus}
1. **Students**: enter the name of every student and, if you like, the last day on which the course may be opened. Every student gets a personal code at once.
2. **Print code cards** saves the codes as cards in a PDF file.
3. **Export course file** makes one encrypted file (.mclass) for all students. Give it to the students, for example on a USB stick, with their personal code.
4. After a change, export again. Students open the new file, and their progress stays.
5. **Change date** changes the last day; **Delete** removes a student, whose code then no longer opens the next course file.
![Students](stus)
## Results {#res}
A student saves a small result file (.mresult) and gives it to you. **Results**, **Read result files** shows for every student the progress, the quiz results, the study time and the last day of study. **Passages replayed most** shows where the students go back in the videos; click a picture to open this place. Click a student to see only this student. **Save as PDF** saves the table.
## Show a lesson with a projector or in a meeting
A projector works at once. For screen sharing, first turn on **Allow screen sharing** in Settings. The protection against recordings is off during this time. It is on again when you sign out.
## Settings for teachers
**Lesson files** shows where the encrypted lessons are, and **Move to another disk** moves them. **Change password** sets a new password.
# For students {#stu,imp}
1. Install the program and choose **Open course file**, then **Choose file**. Choose the file from your teacher.
2. Choose **Student** and enter your personal code, then **Sign in**.
3. The **Foyer** shows where you stopped. **Open lesson** opens this place.
4. **Courses** shows all courses as cards with your progress.
5. **My progress**, **Save result file**: give this file to your teacher.
# The lesson {#les}
- **Outline** on the right: the chapters (arrows to change), the sections as notes on a staff, and the files of the open section. A tick shows a finished file, a lock a closed section.
- **Video and sound:** play and pause (Space), stop, 10 seconds back or forward (arrow keys: 5 seconds), one picture back or forward (comma, full stop).
- **Speed knob:** 0.4 to 1.6 times the speed without changing the pitch. **Volume knob** next to it. Turn a knob by dragging it up or down, with the mouse wheel, or with the small − and + buttons below it. A double-click sets normal speed (1.00×) or 80 % volume.
- **A** and **B** mark the start and the end of a passage that repeats until you press the cross.
- **Subtitles** (S) shows the spoken text, if the teacher has approved it. The tab **Text** lists all lines; click one to go there.
- **Mirror** (M) shows your camera beside the video, to compare your posture. Nothing is recorded.
- **Pictures:** zoom with plus and minus, **Fit**, **Rotate**. **PDF and Word:** pages, zoom and search in the document.
- **Notes** (N): write a note at the present place. It is saved with the time or the page. Click it later to go back there.
- **Quiz:** answer the questions of a section. The best result counts.
- **Full screen** (F).
![A lesson](les)
# Notes and search {#nts,find}
- **Notes** lists all your notes with course, file and date. Click a note to open the lesson there. **Save notes as PDF** saves all of them.
- **Search** finds titles, sections, subtitles, text in PDF and Word files, and your notes. Other endings of a word are found too. Click a result to open the lesson exactly there.
# My progress {#my}
For every course you see your progress, your study time and your quiz results, and the passages that you replayed most. **Save result file** saves a small file (.mresult) for your teacher. It contains only your progress, not the lessons.
# AI features {#ai}
Masterclass works without AI, on purpose. Your lessons are your own work, so the program does not analyse them, learn from them or change them. It treats every lesson the same way and does exactly what you tell it.
## A smart search without AI
The search still makes it easy to find things:
- It finds other forms of a word: "phrasing" also finds "phrase" and "phrases", and "смычок" also finds "смычком".
- Capital and small letters do not matter, and ё counts as е.
- With several words, it shows the places where all of them appear.
- Chinese is found character by character, exactly as typed.
# What the protection can do
- All lesson files are encrypted on the disk and in the course file. They are opened only inside the program.
- Saving, copying, selecting, printing and dragging are switched off for teachers and students.
- In screenshots and screen recordings the window appears as a dark panel with the message "Screen pictures and recordings of the lessons are not allowed" (on Windows 7 and older Windows 10: a black window). The program itself stays on the screen. The name of the student moves over the lesson.
- PrintScreen opens the snipping tool of Windows, which shows a frozen picture of the screen. In this picture you see the dark panel instead of the program; after you close the snipping tool, everything is as before.
> No program can stop somebody from filming the screen with a phone, or stop a determined expert who has a valid code. A course file that was already given out cannot be called back. Set an end date if this matters.
<<settings>>
# Keys {#keys}
| Key | What it does |
|---|---|
| Alt+1 to Alt+8 | open a room |
| Space | play or pause |
| Left and right arrow | 5 seconds back or forward |
| Up and down arrow | volume |
| Comma, full stop | one picture back or forward |
| Plus, minus | speed; in pictures and documents: zoom |
| A, B, \ | start and end of a repeated passage, stop repeating |
| S, M, N, F | subtitles, mirror, note at this place, full screen |
| Home | to the beginning |
| Page Up, Page Down | pages of a document |
| F1, F11, Esc | help, full screen window, close a window |
<<data>>
- **Teachers:** the lessons are in the folder "library" inside the data folder, or in the place shown in Settings under "Lesson files". Make a copy of it regularly. It is encrypted, so the copy also needs your password.
<<problems>>
