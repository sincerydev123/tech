; Language page of the installer. The program reads the result from Languages\setup when it starts for the first time,
; so the first window already speaks the right language.
; Silent installation: Setup.exe /S /APPLANG=ru   or   Setup.exe /S /LANGFILE=C:\folder\language-main.txt
!ifndef BUILD_UNINSTALLER
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!include "WinMessages.nsh"

; the very first window names the word "language" in the three languages of the program
!define MUI_LANGDLL_WINDOWTITLE "Language  语言  Язык"
!define MUI_LANGDLL_INFO "Language · 语言 · Язык"

Var ApChoice   ; en, zh, ru, file, ask
Var ApFile     ; translated language-main.txt
Var ApName     ; name of the language in that file
Var ApBox
Var ApBtn
Var ApPath
Var ApInfo
Var ApT1
Var ApT2
Var ApT3
Var ApT5
Var ApT6
Var ApT7
Var ApT8

; reads the beginning of the file $R5 (UTF-8 or UTF-16) into $R6
Function ApHead
  Push $0
  Push $1
  Push $2
  Push $3
  Push $4
  StrCpy $R6 ""
  System::Call 'kernel32::CreateFileW(w "$R5", i 0x80000000, i 1, p 0, i 3, i 0, p 0) p .r0'
  ${If} $0 != -1
    System::Alloc 1024
    Pop $1
    System::Call 'kernel32::ReadFile(p r0, p r1, i 900, *i .r2, p 0) i .r3'
    System::Call 'kernel32::CloseHandle(p r0)'
    System::Call '*$1(&i1 .r3, &i1 .r4)'
    IntOp $3 $3 & 0xFF
    IntOp $4 $4 & 0xFF
    ${If} $3 == 255
    ${AndIf} $4 == 254
      IntOp $4 $1 + 2
      System::Call 'kernel32::lstrcpynW(w .R6, p r4, i 440) p'
    ${Else}
      System::Call 'kernel32::MultiByteToWideChar(i 65001, i 0, p r1, i r2, w .R6, i 1000) i'
    ${EndIf}
    System::Free $1
  ${EndIf}
  Pop $4
  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

; finds the text $R7 in $R6 and returns in $R8 what follows it up to the end of the line or the sign $R9; "" when it is not there
Function ApAfter
  Push $0
  Push $1
  Push $2
  StrCpy $R8 ""
  StrLen $2 $R7
  StrCpy $0 0
  ${Do}
    StrCpy $1 $R6 $2 $0
    ${If} $1 == $R7
      IntOp $0 $0 + $2
      ${Do}
        StrCpy $1 $R6 1 $0
        IntOp $0 $0 + 1
        ${If} $1 == ""
        ${OrIf} $1 == "$\r"
        ${OrIf} $1 == "$\n"
        ${OrIf} $1 == $R9
          ${ExitDo}
        ${EndIf}
        ${If} $1 != " "
        ${OrIf} $R8 != ""
          StrCpy $R8 "$R8$1"
        ${EndIf}
      ${Loop}
      ${ExitDo}
    ${EndIf}
    IntOp $0 $0 + 1
    StrLen $1 $R6
  ${LoopWhile} $0 < $1
  ; spaces at the end
  ${Do}
    StrCpy $1 $R8 1 -1
    ${If} $1 != " "
      ${ExitDo}
    ${EndIf}
    StrCpy $R8 $R8 -1
  ${Loop}
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

; reads the line "language = ..." of $ApFile into $ApName; "" when it is not a language file
Function ApReadName
  StrCpy $R5 $ApFile
  Call ApHead
  StrCpy $R7 "language"
  StrCpy $R9 "$\n"
  Call ApAfter
  StrCpy $ApName ""
  StrCpy $0 $R8 1
  ${If} $0 == "="
    StrCpy $ApName $R8 "" 1
    ${Do}
      StrCpy $0 $ApName 1
      ${If} $0 != " "
        ${ExitDo}
      ${EndIf}
      StrCpy $ApName $ApName "" 1
    ${Loop}
  ${EndIf}
FunctionEnd

; the choice that is offered first
Function ApDefaults
  ${If} $ApChoice != ""
    Return
  ${EndIf}
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/LANGFILE=" $R1
  ${IfNot} ${Errors}
    StrCpy $ApFile $R1
    StrCpy $ApChoice "file"
    Call ApReadName
    Return
  ${EndIf}
  ClearErrors
  ${GetOptions} $R0 "/APPLANG=" $R1
  ${IfNot} ${Errors}
  ${AndIf} $R1 != ""
    StrCpy $ApChoice $R1
    Return
  ${EndIf}
  ${If} ${Silent}
    StrCpy $ApChoice "ask" ; nothing is written: an installed program keeps its language, a new one asks at its first start
    Return
  ${EndIf}
  ; a translated file beside the installer
  ${If} ${FileExists} "$EXEDIR\language-main.txt"
    StrCpy $ApFile "$EXEDIR\language-main.txt"
    Call ApReadName
    ${If} $ApName != ""
    ${AndIf} $ApName != "English"
      StrCpy $ApChoice "file"
      Return
    ${EndIf}
    StrCpy $ApFile ""
    StrCpy $ApName ""
  ${EndIf}
  ; an update: the language that the program uses now
  StrCpy $R5 "$APPDATA\${PRODUCT_NAME}\data\settings.json"
  ${If} ${FileExists} $R5
    Call ApHead
    StrCpy $R7 '"lang":"'
    StrCpy $R9 '"'
    Call ApAfter
    ${If} $R8 == "en"
    ${OrIf} $R8 == "zh"
    ${OrIf} $R8 == "ru"
      StrCpy $ApChoice $R8
      Return
    ${EndIf}
    ${If} $R8 != ""
    ${AndIf} ${FileExists} "$APPDATA\${PRODUCT_NAME}\Languages\$R8.txt"
      StrCpy $ApFile "$APPDATA\${PRODUCT_NAME}\Languages\$R8.txt"
      Call ApReadName
      ${If} $ApName != ""
        StrCpy $ApChoice "file"
        Return
      ${EndIf}
      StrCpy $ApFile ""
    ${EndIf}
  ${EndIf}
  ${If} $LANGUAGE == 2052
    StrCpy $ApChoice "zh"
  ${ElseIf} $LANGUAGE == 1049
    StrCpy $ApChoice "ru"
  ${Else}
    StrCpy $ApChoice "en"
  ${EndIf}
FunctionEnd

; T1 title, T2 subtitle, T3 label, T5 hint, T6 file is not translated, T7 custom language, T8 no file chosen
Function ApTexts
  StrCpy $ApT1 "Program language"
  StrCpy $ApT2 "The program starts in the language that you choose here."
  StrCpy $ApT3 "Language of ${PRODUCT_NAME}:"
  StrCpy $ApT5 "For any other language, choose $\"Custom language$\". Translate the file language-main.txt (supplied with this installer) in Notepad first, then choose it with the button. You can change the language later in Settings."
  StrCpy $ApT6 "This file is not translated yet. Its first line must give the name of your language, for example: language = Français"
  StrCpy $ApT7 "Custom language"
  StrCpy $ApT8 "Choose your translated file with the button $\"language-main.txt...$\", or choose English, 中文 or Русский."
  ${Select} $LANGUAGE
  ${Case} 2052
    StrCpy $ApT1 "程序语言"
    StrCpy $ApT2 "程序将以您在此选择的语言启动。"
    StrCpy $ApT3 "${PRODUCT_NAME} 的语言："
    StrCpy $ApT5 "如需其他语言，请选择“自定义语言”。先用记事本翻译随安装程序提供的 language-main.txt 文件，再用右侧按钮选择该文件。以后可在“设置”中更改语言。"
    StrCpy $ApT6 "此文件尚未翻译。第一行必须写明您的语言名称，例如：language = Français"
    StrCpy $ApT7 "自定义语言"
    StrCpy $ApT8 "请用“language-main.txt...”按钮选择已翻译的文件，或选择 English、中文 或 Русский。"
  ${Case} 1049
    StrCpy $ApT1 "Язык программы"
    StrCpy $ApT2 "Программа запустится на языке, который вы выберете здесь."
    StrCpy $ApT3 "Язык ${PRODUCT_NAME}:"
    StrCpy $ApT5 "Для другого языка выберите «Свой язык». Сначала переведите в Блокноте файл language-main.txt (он прилагается к программе установки), затем выберите его кнопкой справа. Язык можно сменить позже в настройках."
    StrCpy $ApT6 "Этот файл ещё не переведён. В первой строке должно быть название вашего языка, например: language = Français"
    StrCpy $ApT7 "Свой язык"
    StrCpy $ApT8 "Выберите переведённый файл кнопкой «language-main.txt...» или выберите English, 中文 или Русский."
  ${EndSelect}
FunctionEnd

; the button and the line with the file work only for the custom language
Function ApSel
  Pop $0
  ${NSD_GetText} $ApBox $0
  ${If} $0 == $ApT7
    EnableWindow $ApBtn 1
    ${If} $ApName != ""
      ${NSD_SetText} $ApPath "$ApName   ($ApFile)"
      ShowWindow $ApPath 5
    ${Else}
      ShowWindow $ApPath 0
    ${EndIf}
  ${Else}
    EnableWindow $ApBtn 0
    ShowWindow $ApPath 0
  ${EndIf}
FunctionEnd

Function ApBrowse
  Pop $0
  nsDialogs::SelectFileDialog open "$EXEDIR\language-main.txt" "language-main (*.txt)|*.txt"
  Pop $0
  ${If} $0 != ""
    StrCpy $1 $ApFile
    StrCpy $2 $ApName
    StrCpy $ApFile $0
    Call ApReadName
    ${If} $ApName == ""
    ${OrIf} $ApName == "English"
      MessageBox MB_OK|MB_ICONEXCLAMATION $ApT6
      StrCpy $ApFile $1
      StrCpy $ApName $2
    ${EndIf}
    Push $ApBox
    Call ApSel
  ${EndIf}
FunctionEnd

Function ApPage
  Call ApDefaults
  Call ApTexts
  GetDlgItem $0 $HWNDPARENT 1037
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$ApT1"
  GetDlgItem $0 $HWNDPARENT 1038
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$ApT2"
  nsDialogs::Create 1018
  Pop $0
  ${NSD_CreateLabel} 0 4u 100% 12u $ApT3
  Pop $0
  ${NSD_CreateDropList} 0 18u 62% 80u ""
  Pop $ApBox
  ${NSD_CB_AddString} $ApBox "English"
  ${NSD_CB_AddString} $ApBox "中文"
  ${NSD_CB_AddString} $ApBox "Русский"
  ${NSD_CB_AddString} $ApBox $ApT7
  ${NSD_OnChange} $ApBox ApSel
  ${NSD_CreateBrowseButton} 65% 17u 35% 14u "language-main.txt..."
  Pop $ApBtn
  ${NSD_OnClick} $ApBtn ApBrowse
  ${NSD_CreateText} 0 36u 100% 13u ""
  Pop $ApPath
  SendMessage $ApPath ${EM_SETREADONLY} 1 0
  ${NSD_CreateLabel} 0 60u 100% 60u $ApT5
  Pop $ApInfo
  ${Select} $ApChoice
    ${Case} "zh"
      ${NSD_CB_SelectString} $ApBox "中文"
    ${Case} "ru"
      ${NSD_CB_SelectString} $ApBox "Русский"
    ${Case} "file"
      ${NSD_CB_SelectString} $ApBox $ApT7
    ${CaseElse}
      ${NSD_CB_SelectString} $ApBox "English"
  ${EndSelect}
  Push $ApBox
  Call ApSel
  nsDialogs::Show
FunctionEnd

Function ApLeave
  ${NSD_GetText} $ApBox $0
  Call ApTexts
  ${If} $0 == "English"
    StrCpy $ApChoice "en"
  ${ElseIf} $0 == "中文"
    StrCpy $ApChoice "zh"
  ${ElseIf} $0 == "Русский"
    StrCpy $ApChoice "ru"
  ${ElseIf} $ApName == ""
    MessageBox MB_OK|MB_ICONINFORMATION $ApT8
    Abort
  ${Else}
    StrCpy $ApChoice "file"
  ${EndIf}
FunctionEnd

!macro customPageAfterChangeDir
  Page custom ApPage ApLeave
!macroend

; the result for the program
!macro customInstall
    Call ApDefaults
    ${If} $ApChoice == "file"
      CreateDirectory "$INSTDIR\Languages\setup"
      ClearErrors
      CopyFiles /SILENT "$ApFile" "$INSTDIR\Languages\setup\language-main.txt"
      ${If} ${Errors}
        StrCpy $ApChoice "ask"
      ${EndIf}
    ${EndIf}
    ${If} $ApChoice != "ask"
      CreateDirectory "$INSTDIR\Languages\setup"
      FileOpen $0 "$INSTDIR\Languages\setup\choice.txt" w
      FileWrite $0 $ApChoice
      FileClose $0
    ${EndIf}
!macroend
!endif
