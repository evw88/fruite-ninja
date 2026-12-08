import os
import sys
import shutil
import urllib.request
import zipfile
import subprocess
from pathlib import Path

def setup_android_sdk():
    sdk_root = Path("D:/AndroidSDK").resolve()
    cmdline_dir = sdk_root / "cmdline-tools"
    cmdline_dir.mkdir(parents=True, exist_ok=True)
    
    zip_url = "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip"
    zip_path = cmdline_dir / "cmdline-tools.zip"

    latest_dir = cmdline_dir / "latest"
    if not (latest_dir / "bin" / "sdkmanager.bat").exists():
        print("[1/4] Downloading official Android Command-line Tools from Google...")
        urllib.request.urlretrieve(zip_url, zip_path)
        print("[2/4] Extracting cmdline-tools...")
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(cmdline_dir)
        zip_path.unlink(missing_ok=True)

        extracted_cmdline = cmdline_dir / "cmdline-tools"
        if extracted_cmdline.exists():
            if latest_dir.exists():
                shutil.rmtree(latest_dir)
            extracted_cmdline.rename(latest_dir)

    sdkmanager = latest_dir / "bin" / "sdkmanager.bat"
    print(f"[OK] sdkmanager ready at: {sdkmanager}")

    # Configure Flutter to use D:/AndroidSDK
    print("[3/4] Configuring Flutter android-sdk path...")
    subprocess.run(f'flutter config --android-sdk "{sdk_root}"', shell=True, check=False)

    # Accept licenses
    print("[4/4] Registering accepted license hashes...")
    lic_dir = sdk_root / "licenses"
    lic_dir.mkdir(parents=True, exist_ok=True)
    hashes = [
        "89337d1205779019f3d61b4e35920397a3b7f564",
        "d56f5187479451eabf01fb78717786dd838575d1",
        "24333f8a63b682569dd310147f5477da2b4f2495",
        "84831b9409646a256e307309180c420e864c2c20",
        "791244273588e101b830466d5b74131970e63d5e",
        "de939d3a12037ea0405e2847b6cf040c11f9618b",
        "33b6a2b64925e824e6177d613721769bc4e0430c",
        "601085b94cd77f6b44ab8673803460727806bf0d",
        "859f317696f67ef3d7f30a50a5560e7834b43903",
        "e9acab5b5fbb560a72cfa4f69c30edc4404990da"
    ]
    hash_content = "\n".join(hashes) + "\n"
    for name in ["android-sdk-license", "android-ndk-license", "android-sdk-preview-license", "android-sdk-arm-dbt-license", "android-googletv-license", "mips-android-sysimage-license"]:
        (lic_dir / name).write_text(hash_content, encoding='utf-8')

    # Install essential platform-tools and platform 34
    print("Installing Android SDK Platform 34 and Build Tools...")
    subprocess.run(
        f'"{sdkmanager}" --sdk_root="{sdk_root}" "platforms;android-34" "build-tools;34.0.0" "platform-tools"',
        shell=True,
        input=b"y\ny\ny\ny\ny\n",
        check=False
    )

    print("[SUCCESS] Android SDK setup complete!")

if __name__ == "__main__":
    setup_android_sdk()
