; What the installer for Windows does besides what electron-builder has it do: it asks where to put the
; application, and sees to it that it gets a folder of its own there. All that is in that folder goes
; when the application is updated or removed.

; It is called by its Chinese name where the installer speaks Chinese, and by the other one everywhere else: on
; its pages, on the desktop, in the start menu and in the list from which it can be removed.
!define CHINESE_NAME "${PRODUCT_NAME}"
Var called
!define /redef PRODUCT_NAME "$called"
!define /redef SHORTCUT_NAME "$called"
!define /redef UNINSTALL_DISPLAY_NAME "$called ${VERSION}"

!macro findName
  ; the lower ten bits are the language, whatever the country, and 4 is Chinese
  IntOp $called $LANGUAGE & 0x3FF
  ${If} $called == 4
    StrCpy $called "${CHINESE_NAME}"
  ${Else}
    StrCpy $called "Train Sandbox"
  ${EndIf}
!macroend

!macro preInit
  !insertmacro findName
!macroend

!macro customUnInit
  !insertmacro findName
!macroend

!ifndef BUILD_UNINSTALLER
  ; whoever looks for another place gets a folder of the same name in there
  InstallDir "$LOCALAPPDATA\Programs\${APP_FILENAME}"
  ; right on a disk too, since it is in that folder and not between everything else
  AllowRootDirInstall true
!endif

!macro customInit
  ; this one has been made by now, and is of no use yet if there is nothing in it
  SetOutPath "$TEMP"
  RMDir "$LOCALAPPDATA\Programs\${APP_FILENAME}"
  ClearErrors
!macroend

; It is always for the one who installs it: that takes no password, and one question less.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customPageAfterChangeDir
  Var folder

  !insertmacro skipPageIfUpdated
  !define MUI_PAGE_CUSTOMFUNCTION_LEAVE checkFolder
  !insertmacro MUI_PAGE_DIRECTORY
  ; the page sets $INSTDIR once more when it has been left, so what has been found has to wait for the next one
  !define MUI_PAGE_CUSTOMFUNCTION_PRE takeFolder

  Function checkFolder
    StrCpy $folder $INSTDIR
    StrCpy $0 $folder 1 -1
    ${If} $0 == "\"
      StrCpy $folder $folder -1
    ${EndIf}
    ; it is its own if an earlier version is in it, or if it has the name and nothing in it
    ${DoUntil} ${FileExists} "$folder\${UNINSTALL_FILENAME}"
      ${GetFileName} "$folder" $0
      ${DirState} "$folder" $1
      ${If} $0 == "${APP_FILENAME}"
      ${AndIf} $1 != 1
        ${Break}
      ${EndIf}
      StrCpy $folder "$folder\${APP_FILENAME}"
    ${Loop}

    ClearErrors
    CreateDirectory "$folder"
    GetTempFileName $0 "$folder"
    ${If} ${Errors}
      StrCpy $0 "$(cannotWrite)"
      ${If} $0 == ""
        StrCpy $0 "${CANNOT_WRITE}"
      ${EndIf}
      MessageBox MB_OK|MB_ICONEXCLAMATION "$0"
      Abort
    ${EndIf}
    Delete $0
  FunctionEnd

  Function takeFolder
    ; it has not been asked for if this is an update that runs by itself
    ${If} $folder != ""
      StrCpy $INSTDIR $folder
    ${EndIf}
  FunctionEnd
!macroend

!macro customInstall
  ; electron-builder has put a copy of the installer here, for updates that fetch only what has changed. There are none
  Delete "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}"
  ${GetParent} "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}" $0
  RMDir $0
  ClearErrors
!macroend

; for the languages that are not at the end of this file
!define CANNOT_WRITE "Nothing can be written there. Please choose another folder:$\r$\n$folder"

!macro customHeader
  !ifndef BUILD_UNINSTALLER
    !pragma warning disable 6040
    LangString cannotWrite ${LANG_SIMPCHINESE} "这个位置写不进去，请换一个文件夹：$\r$\n$folder"
    LangString cannotWrite ${LANG_TRADCHINESE} "這個位置無法寫入，請換一個資料夾：$\r$\n$folder"
    LangString cannotWrite ${LANG_JAPANESE} "この場所には書き込めません。別のフォルダーを選んでください：$\r$\n$folder"
    LangString cannotWrite ${LANG_ENGLISH} "${CANNOT_WRITE}"
  !endif
!macroend
