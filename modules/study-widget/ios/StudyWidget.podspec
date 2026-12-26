Pod::Spec.new do |s|
  s.name           = 'StudyWidget'
  s.version        = '1.0.0'
  s.summary        = 'Feeds the home-screen widget and the Kronometre Live Activity.'
  s.description    = 'Expo module that writes the widget snapshot to the app group and runs the Kronometre Live Activity.'
  s.license        = { :type => 'MIT' }
  s.author         = 'TusAnkim'
  s.homepage       = 'https://tusankim.com'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.resource_bundles = { 'StudyWidget_privacy' => ['PrivacyInfo.xcprivacy'] }
end
