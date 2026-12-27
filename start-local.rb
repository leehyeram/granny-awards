#!/usr/bin/env ruby
# encoding: utf-8
# Lightweight local server for Granny Awards (static files + live YouTube search endpoint)
require 'socket'
require 'uri'
require 'net/http'
require 'json'

PORT = (ENV['PORT'] || 8088).to_i
ROOT = File.expand_path(__dir__)

MIME = {
  '.html' => 'text/html; charset=utf-8',
  '.css'  => 'text/css; charset=utf-8',
  '.js'   => 'application/javascript; charset=utf-8',
  '.json' => 'application/json; charset=utf-8',
  '.sql'  => 'text/plain; charset=utf-8',
  '.svg'  => 'image/svg+xml',
  '.png'  => 'image/png',
  '.jpg'  => 'image/jpeg',
  '.jpeg' => 'image/jpeg',
  '.webp' => 'image/webp',
  '.ico'  => 'image/x-icon',
}.freeze

def search_youtube(query)
  q = (query || '').strip
  return [] if q.empty?

  uri = URI("https://www.youtube.com/results?search_query=#{URI.encode_www_form_component(q)}")
  req = Net::HTTP::Get.new(uri)
  req['User-Agent'] = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  req['Accept-Language'] = 'ko-KR,ko;q=0.9,en-US;q=0.8'

  res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 6) { |h| h.request(req) }
  body = res.body.to_s.force_encoding('UTF-8')
  match = body.match(/var ytInitialData = (\{.*?\});<\/script>/)
  return [] unless match

  data = JSON.parse(match[1])
  sections = data.dig('contents', 'twoColumnSearchResultsRenderer', 'primaryContents', 'sectionListRenderer', 'contents') || []
  results = []

  sections.each do |sec|
    items = sec.dig('itemSectionRenderer', 'contents') || []
    items.each do |item|
      vr = item['videoRenderer']
      next unless vr && vr['videoId']

      vid = vr['videoId']
      title = vr.dig('title', 'runs', 0, 'text') || vr.dig('title', 'simpleText') || ''
      channel = vr.dig('ownerText', 'runs', 0, 'text') || vr.dig('longBylineText', 'runs', 0, 'text') || ''
      duration = vr.dig('lengthText', 'simpleText') || ''

      results << {
        id: vid,
        title: title,
        channel: channel,
        duration: duration,
        thumbnail: "https://i.ytimg.com/vi/#{vid}/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=#{vid}",
      }
      break if results.size >= 5
    end
    break if results.size >= 5
  end

  results
rescue StandardError => e
  warn "YouTube search error: #{e.message}"
  []
end

def write_response(sock, status, content_type, body, head_only = false)
  bytes = body.to_s.b
  sock.write("HTTP/1.1 #{status}\r\n")
  sock.write("Content-Type: #{content_type}\r\n")
  sock.write("Content-Length: #{bytes.bytesize}\r\n")
  sock.write("Cache-Control: no-cache\r\n")
  sock.write("Access-Control-Allow-Origin: *\r\n")
  sock.write("Connection: close\r\n\r\n")
  sock.write(bytes) unless head_only
end

server = TCPServer.new('127.0.0.1', PORT)
puts "Granny Awards server running at http://localhost:#{PORT}"
$stdout.flush

loop do
  client = server.accept
  Thread.new(client) do |sock|
    begin
      request_line = sock.gets
      next unless request_line
      method, raw_target, = request_line.split(' ')
      while (line = sock.gets) && line != "\r\n"; end

      path_part, query_part = (raw_target || '/').split('?', 2)
      path = URI.decode_www_form_component(path_part || '/')

      if path == '/api/youtube-search'
        params = URI.decode_www_form(query_part || '').to_h
        items = search_youtube(params['q'])
        payload = JSON.generate({ items: items })
        write_response(sock, '200 OK', 'application/json; charset=utf-8', payload, method == 'HEAD')
        next
      end

      path = '/index.html' if path == '/'
      full_path = File.expand_path(File.join(ROOT, path))

      if full_path.start_with?(ROOT) && File.file?(full_path)
        body = File.binread(full_path)
        ext = File.extname(full_path).downcase
        ctype = MIME[ext] || 'application/octet-stream'
        write_response(sock, '200 OK', ctype, body, method == 'HEAD')
      else
        write_response(sock, '404 Not Found', 'text/plain; charset=utf-8', 'Not Found', method == 'HEAD')
      end
    rescue StandardError
      # ignore client disconnects
    ensure
      sock.close rescue nil
    end
  end
end
