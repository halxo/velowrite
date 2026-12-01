cask "velowrite" do
  version "1.3.0"
  sha256 :no_check

  url "https://github.com/halxo/velowrite/releases/download/v#{version}/VeloWrite-#{version}-universal.dmg"
  name "VeloWrite"
  desc "Ultra-fast, local-first document editor with sub-16ms input latency"
  homepage "https://halxo.github.io/velowrite/"

  livecheck do
    url :url
    strategy :github_latest
  end

  app "VeloWrite.app"

  zap trash: [
    "~/Library/Application Support/velowrite",
    "~/Library/Preferences/com.halxo.velowrite.plist",
  ]
end
