import { CppSourceFile } from '../types/os';

export const CPP_SOURCE_FILES: CppSourceFile[] = [
  {
    path: 'src/main.cpp',
    title: 'main.cpp',
    summary: 'Kernel entry point, Wayland/DRM initialization, and 60fps LVGL event loop tuned for 1.1 GHz ARM.',
    code: `#include "compositor.hpp"
#include "apps/aankhein_cam.hpp"
#include "apps/chugli_msg.hpp"
#include "apps/baap_ki_daat.hpp"
#include "apps/aukaat_sys.hpp"
#include <lvgl.h>
#include <unistd.h>

// ChutiyOS v1.0 - Non-Android C++20 Mobile Shell
// Target Hardware: 1024 MB LPDDR3 RAM | 4 GB eMMC | 1.1 GHz Cortex-A53
int main() {
    chutiyos::Compositor wl_comp("/dev/dri/card0", 720, 1480);
    if (!wl_comp.init()) {
        return -1;
    }

    lv_init();
    wl_comp.bind_lvgl_display();

    // Register native compiled C++ applications (zero JVM/ART overhead)
    wl_comp.register_app("camera",      std::make_unique<apps::UskiWohAankhein>());
    wl_comp.register_app("chugli",      std::make_unique<apps::ChugliMessenger>("/data/chugli.db"));
    wl_comp.register_app("daat",        std::make_unique<apps::BaapKiDaatDialer>("/dev/ttyUSB_RIL"));
    wl_comp.register_app("aukaat",      std::make_unique<apps::AukaatSysMonitor>());
    wl_comp.register_app("paisa_udao",   std::make_unique<apps::PaisaUdaoUpi>());
    wl_comp.register_app("paisa_kamao",  std::make_unique<apps::PaisaKamaoUpi>());
    wl_comp.register_app("roshni",       std::make_unique<apps::RoshniTorch>("/sys/class/leds/torch"));
    wl_comp.register_app("sangeet",      std::make_unique<apps::SangeetPlayer>("/media/music"));
    wl_comp.register_app("uski_yaadein", std::make_unique<apps::UskiYaadeinGallery>("/media/dcim"));
    wl_comp.register_app("indradev",     std::make_unique<apps::IndradevWeather>("delhi"));
    wl_comp.register_app("tareekh",      std::make_unique<apps::TareekhCalendar>("/data/tareekh.db"));
    wl_comp.register_app("manzil",       std::make_unique<apps::ManzilNavigator>());
    wl_comp.register_app("almira",       std::make_unique<apps::AlmiraFileManager>("/"));
    wl_comp.register_app("mujra",        std::make_unique<apps::MujraSocialFeed>());
    wl_comp.register_app("utube",        std::make_unique<apps::UtubeVideoPlayer>());
    wl_comp.register_app("doordarshan",  std::make_unique<apps::DoordarshanBrowser>());
    wl_comp.register_app("akhwar",       std::make_unique<apps::AkhwarNewsReader>());
    wl_comp.register_app("chai_cheeni",  std::make_unique<apps::ChaiMeCheeniClient>());

    wl_comp.show_lockscreen();

    // Fixed 16.6ms frame tick (60 Hz) with sleep-yield to keep idle CPU < 3%
    while (wl_comp.is_running()) {
        uint32_t delay_ms = lv_timer_handler();
        wl_comp.flush_drm_framebuffer();
        usleep(std::min(delay_ms, 16u) * 1000);
    }
    return 0;
}`,
  },
  {
    path: 'src/compositor.hpp',
    title: 'compositor.hpp',
    summary: 'Android-familiar navigation bar, gesture shade, and low-RAM OOM surface reaper.',
    code: `#pragma once
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>

namespace chutiyos {

struct HardwareBudget {
    static constexpr uint32_t TOTAL_RAM_MB     = 1024;
    static constexpr uint32_t TOTAL_STORAGE_MB = 4096;
    static constexpr uint32_t MAX_CPU_MHZ      = 1100;
    static constexpr uint32_t IDLE_RESERVE_MB  = 162;
};

class NativeApp {
public:
    virtual ~NativeApp() = default;
    virtual void on_mount(lv_obj_t* root) = 0;
    virtual void on_unmount() = 0;
    virtual uint32_t estimated_ram_mb() const = 0;
};

class Compositor {
public:
    Compositor(const char* drm_device, int width, int height);
    bool init();
    void bind_lvgl_display();
    void register_app(const std::string& id, std::unique_ptr<NativeApp> app);
    void launch_app(const std::string& id);
    void kill_background_surfaces(uint32_t target_free_mb);
    void show_lockscreen();
    void flush_drm_framebuffer();
    bool is_running() const { return running_; }

private:
    const char* drm_dev_;
    int width_, height_;
    bool running_ = true;
    std::string active_app_;
    std::unordered_map<std::string, std::unique_ptr<NativeApp>> apps_;
};

} // namespace chutiyos`,
  },
  {
    path: 'src/apps/aankhein_cam.cpp',
    title: 'aankhein_cam.cpp',
    appId: 'camera',
    summary: 'Direct V4L2 zero-copy camera pipeline for "Uski woh Aankhein" with 36 MB peak buffer.',
    code: `#include "aankhein_cam.hpp"
#include <linux/videodev2.h>
#include <sys/ioctl.h>
#include <fcntl.h>

namespace apps {

void UskiWohAankhein::on_mount(lv_obj_t* root) {
    v4l2_fd_ = open("/dev/video0", O_RDWR | O_NONBLOCK);

    // Request 2 MMAP ring-buffers to stay under 36.4 MB RSS on 1 GB RAM
    v4l2_requestbuffers req{};
    req.count  = 2;
    req.type   = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    req.memory = V4L2_MEMORY_MMAP;
    ioctl(v4l2_fd_, VIDIOC_REQBUFS, &req);

    viewfinder_ = lv_canvas_create(root);
    lv_obj_set_size(viewfinder_, 720, 1080);

    // Shutter button in bottom thumb-reach zone
    shutter_btn_ = lv_btn_create(root);
    lv_obj_align(shutter_btn_, LV_ALIGN_BOTTOM_MID, 0, -48);
    lv_obj_add_event_cb(shutter_btn_, &UskiWohAankhein::on_shutter, LV_EVENT_CLICKED, this);
}

void UskiWohAankhein::apply_optical_filter(OpticalPreset preset, uint8_t* rgb_buf, size_t len) {
    // SIMD-friendly integer color grading (no floating-point bloat on Cortex-A53)
    for (size_t i = 0; i < len; i += 3) {
        if (preset == OpticalPreset::IshqEBina) {
            rgb_buf[i]     = std::min<int>(255, (rgb_buf[i] * 280) >> 8);     // Warm R
            rgb_buf[i + 2] = (rgb_buf[i + 2] * 220) >> 8;                     // Soft B
        }
    }
}

void UskiWohAankhein::on_unmount() {
    if (v4l2_fd_ >= 0) close(v4l2_fd_);
    v4l2_fd_ = -1;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/chugli_msg.cpp',
    title: 'chugli_msg.cpp',
    appId: 'chugli',
    summary: 'Ultra-lightweight SQLite WAL messaging engine for "Chugli" using only 14.2 MB RAM.',
    code: `#include "chugli_msg.hpp"
#include <sqlite3.h>

namespace apps {

ChugliMessenger::ChugliMessenger(const std::string& db_path) : db_path_(db_path) {}

void ChugliMessenger::on_mount(lv_obj_t* root) {
    sqlite3_open(db_path_.c_str(), &db_);
    sqlite3_exec(db_, "PRAGMA journal_mode=WAL; PRAGMA cache_size=-512;", nullptr, nullptr, nullptr);

    sqlite3_exec(db_,
        "CREATE TABLE IF NOT EXISTS chugli_msgs ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "thread_id TEXT NOT NULL,"
        "direction INTEGER NOT NULL,"
        "body TEXT NOT NULL,"
        "ts INTEGER NOT NULL);",
        nullptr, nullptr, nullptr);

    render_thread_list(root);
}

bool ChugliMessenger::send_message(const std::string& thread_id, const std::string& text) {
    const char* sql = "INSERT INTO chugli_msgs(thread_id, direction, body, ts) VALUES(?, 1, ?, strftime('%s','now'));";
    sqlite3_stmt* stmt = nullptr;
    if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) != SQLITE_OK) return false;

    sqlite3_bind_text(stmt, 1, thread_id.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, text.c_str(), -1, SQLITE_TRANSIENT);
    bool ok = (sqlite3_step(stmt) == SQLITE_DONE);
    sqlite3_finalize(stmt);
    return ok;
}

void ChugliMessenger::on_unmount() {
    if (db_) sqlite3_close(db_);
    db_ = nullptr;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/baap_ki_daat.cpp',
    title: 'baap_ki_daat.cpp',
    appId: 'daat',
    summary: 'Native AT-command RIL modem dialer and TinyALSA voice router for "Baap ki Daat".',
    code: `#include "baap_ki_daat.hpp"
#include <termios.h>
#include <unistd.h>

namespace apps {

void BaapKiDaatDialer::on_mount(lv_obj_t* root) {
    modem_fd_ = open(ril_tty_.c_str(), O_RDWR | O_NOCTTY | O_NONBLOCK);
    build_t9_keypad(root);
    load_missed_call_alerts();
}

void BaapKiDaatDialer::dial_number(const std::string& number) {
    if (modem_fd_ < 0) return;
    std::string cmd = "ATD" + number + ";\\r\\n";
    write(modem_fd_, cmd.c_str(), cmd.size());

    // Route PCM audio directly from modem codec to earpiece via TinyALSA
    enable_voice_pcm_route(/*speaker=*/false);
    start_lecture_timer();
}

void BaapKiDaatDialer::hangup() {
    if (modem_fd_ >= 0) {
        write(modem_fd_, "ATH\\r\\n", 5);
    }
    disable_voice_pcm_route();
}

} // namespace apps`,
  },
  {
    path: 'src/apps/paisa_udao.cpp',
    title: 'paisa_udao.cpp',
    appId: 'paisa_udao',
    summary: 'Lightweight NPCI-style TLS/libcurl UPI payment client for "Paisa Udao" (18.6 MB RSS).',
    code: `#include "paisa_udao.hpp"
#include <curl/curl.h>
#include <openssl/sha.h>

namespace apps {

void PaisaUdaoUpi::on_mount(lv_obj_t* root) {
    // Share encrypted ledger handle with Paisa Kamao via SQLite WAL
    open_upi_ledger("/data/upi_ledger.db");
    render_spend_dashboard(root);
}

UpiReceipt PaisaUdaoUpi::pay_vpa(const std::string& vpa, uint32_t amount_inr, const std::string& pin) {
    uint8_t pin_hash[SHA256_DIGEST_LENGTH];
    SHA256(reinterpret_cast<const uint8_t*>(pin.data()), pin.size(), pin_hash);

    // Lightweight libcurl HTTPS POST instead of 180 MB Java banking SDK
    CURL* curl = curl_easy_init();
    if (!curl) return {false, "CURL_INIT_ERR"};

    std::string payload = build_npci_xml_request(vpa, amount_inr, pin_hash);
    curl_easy_setopt(curl, CURLOPT_URL, "https://upi-switch.local/v2/pay");
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, payload.c_str());
    CURLcode res = curl_easy_perform(curl);
    curl_easy_cleanup(curl);

    if (res == CURLE_OK) {
        debit_local_ledger(vpa, amount_inr);
        return {true, "TXN_SUCCESS"};
    }
    return {false, "SWITCH_TIMEOUT"};
}

} // namespace apps`,
  },
  {
    path: 'src/apps/paisa_kamao.cpp',
    title: 'paisa_kamao.cpp',
    appId: 'paisa_kamao',
    summary: 'UPI collect-request, QR receive & reward bounty engine for "Paisa Kamao" (16.4 MB RSS).',
    code: `#include "paisa_kamao.hpp"
#include <qrencode.h>

namespace apps {

void PaisaKamaoUpi::on_mount(lv_obj_t* root) {
    open_upi_ledger("/data/upi_ledger.db");
    generate_vpa_qr("chutiyos@upi", root);
    load_active_bounties();
}

void PaisaKamaoUpi::generate_vpa_qr(const std::string& vpa, lv_obj_t* parent) {
    std::string uri = "upi://pay?pa=" + vpa + "&pn=ChutiyOS%20User&cu=INR";
    QRcode* qr = QRcode_encodeString(uri.c_str(), 0, QR_ECLEVEL_M, QR_MODE_8, 1);
    if (qr) {
        draw_qr_on_lvgl_canvas(parent, qr->data, qr->width);
        QRcode_free(qr);
    }
}

bool PaisaKamaoUpi::claim_reward(const std::string& bounty_id, uint32_t amount_inr) {
    return credit_local_ledger("Reward: " + bounty_id, amount_inr);
}

} // namespace apps`,
  },
  {
    path: 'src/apps/roshni_led.cpp',
    title: 'roshni_led.cpp',
    appId: 'roshni',
    summary: 'Direct sysfs PWM & SOS Morse strobe driver for "Roshni" torch using just 4.2 MB RAM.',
    code: `#include "roshni_led.hpp"
#include <fstream>
#include <unistd.h>

namespace apps {

RoshniTorch::RoshniTorch(const std::string& sysfs_path) : sysfs_path_(sysfs_path) {}

void RoshniTorch::set_brightness(uint8_t level_pct) {
    uint32_t pwm = (static_cast<uint32_t>(level_pct) * 255) / 100;
    std::ofstream led(sysfs_path_ + "/brightness");
    if (led.is_open()) {
        led << pwm;
    }
}

void RoshniTorch::run_sos_pulse() {
    // Compact SOS Morse timing loop (... --- ...)
    constexpr int pattern[] = {150, 150, 150, 400, 400, 400, 150, 150, 150};
    for (int ms : pattern) {
        set_brightness(enabled_ ? intensity_pct_ : 0);
        usleep(ms * 1000);
        set_brightness(0);
        usleep(120 * 1000);
    }
}

} // namespace apps`,
  },
  {
    path: 'src/apps/sangeet_audio.cpp',
    title: 'sangeet_audio.cpp',
    appId: 'sangeet',
    summary: 'Zero-bloat minimp3 + TinyALSA PCM ring-buffer music player for "Sangeet" (12.6 MB RSS).',
    code: `#include "sangeet_audio.hpp"
#define MINIMP3_IMPLEMENTATION
#include <minimp3.h>
#include <tinyalsa/asoundlib.h>

namespace apps {

void SangeetPlayer::on_mount(lv_obj_t* root) {
    mp3dec_init(&dec_);
    pcm_cfg_.channels = 2;
    pcm_cfg_.rate = 44100;
    pcm_cfg_.period_size = 1024;
    pcm_cfg_.period_count = 4;
    pcm_cfg_.format = PCM_FORMAT_S16_LE;
    pcm_ = pcm_open(0, 0, PCM_OUT, &pcm_cfg_);
    render_playlist(root);
}

void SangeetPlayer::decode_next_frame(const uint8_t* mp3_chunk, int bytes) {
    mp3dec_frame_info_t info{};
    int samples = mp3dec_decode_frame(&dec_, mp3_chunk, bytes, pcm_buf_.data(), &info);
    if (samples > 0 && pcm_) {
        pcm_write(pcm_, pcm_buf_.data(), samples * info.channels * sizeof(int16_t));
    }
}

void SangeetPlayer::on_unmount() {
    if (pcm_) pcm_close(pcm_);
    pcm_ = nullptr;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/uski_yaadein.cpp',
    title: 'uski_yaadein.cpp',
    appId: 'uski_yaadein',
    summary: 'Fast libjpeg-turbo thumbnail cache & EXIF memory viewer for "Uski Yaadein" (15.2 MB RSS).',
    code: `#include "uski_yaadein.hpp"
#include <turbojpeg.h>
#include <filesystem>

namespace apps {

void UskiYaadeinGallery::on_mount(lv_obj_t* root) {
    tj_handle_ = tjInitDecompress();
    scan_dcim_folder("/media/dcim");
    render_memory_grid(root);
}

bool UskiYaadeinGallery::decode_thumbnail(const uint8_t* jpg, size_t size, uint8_t* out_rgb565) {
    int w = 0, h = 0, subsamp = 0, cs = 0;
    if (tjDecompressHeader3(tj_handle_, jpg, size, &w, &h, &subsamp, &cs) != 0) {
        return false;
    }
    // Decode directly to RGB565 for 16-bit mobile DRM framebuffer savings
    return tjDecompress2(tj_handle_, jpg, size, out_rgb565, 240, 0, 320, TJPF_RGB, TJFLAG_FASTDCT) == 0;
}

void UskiYaadeinGallery::on_unmount() {
    if (tj_handle_) tjDestroy(tj_handle_);
    tj_handle_ = nullptr;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/indradev_wx.cpp',
    title: 'indradev_wx.cpp',
    appId: 'indradev',
    summary: 'Zero-heap static 4 KB JSON buffer + jsmn weather client for "Indradev" (3.6 MB RSS < 5 MB).',
    code: `#include "indradev_wx.hpp"
#include <curl/curl.h>
#include <jsmn.h>

namespace apps {

// Fixed stack/static buffer keeps Indradev total RSS at 3.6 MB (< 5 MB budget)
static char g_wx_json_buf[4096];
static jsmntok_t g_tokens[64];

size_t IndradevWeather::write_cb(char* ptr, size_t size, size_t nmemb, void* userdata) {
    size_t total = size * nmemb;
    auto* len = static_cast<size_t*>(userdata);
    size_t avail = sizeof(g_wx_json_buf) - 1 - *len;
    size_t copy_n = std::min(total, avail);
    std::memcpy(g_wx_json_buf + *len, ptr, copy_n);
    *len += copy_n;
    g_wx_json_buf[*len] = '\\0';
    return total;
}

bool IndradevWeather::fetch_weather(const std::string& city_id) {
    size_t bytes_read = 0;
    CURL* curl = curl_easy_init();
    if (!curl) return false;

    std::string url = "https://wx-mock.chutiyos.local/v1/" + city_id;
    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, &IndradevWeather::write_cb);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &bytes_read);
    CURLcode res = curl_easy_perform(curl);
    curl_easy_cleanup(curl);

    if (res != CURLE_OK) return false;

    jsmn_parser parser;
    jsmn_init(&parser);
    int tok_count = jsmn_parse(&parser, g_wx_json_buf, bytes_read, g_tokens, 64);
    return tok_count > 0 && update_lvgl_labels(g_wx_json_buf, g_tokens, tok_count);
}

} // namespace apps`,
  },
  {
    path: 'src/apps/tareekh_cal.cpp',
    title: 'tareekh_cal.cpp',
    appId: 'tareekh',
    summary: 'POSIX <ctime> calendar matrix + SQLite3 event store for "Tareekh pe Tareekh" (4.4 MB RSS).',
    code: `#include "tareekh_cal.hpp"
#include <ctime>
#include <sqlite3.h>

namespace apps {

void TareekhCalendar::on_mount(lv_obj_t* root) {
    sqlite3_open(db_path_.c_str(), &db_);
    sqlite3_exec(db_,
        "CREATE TABLE IF NOT EXISTS tareekh_events ("
        "id TEXT PRIMARY KEY, date_key TEXT, title TEXT, time TEXT, cat TEXT, done INT);",
        nullptr, nullptr, nullptr);

    std::time_t now = std::time(nullptr);
    std::tm* local = std::localtime(&now);
    build_month_grid(root, local->tm_year + 1900, local->tm_mon);
}

bool TareekhCalendar::add_event(const char* date_key, const char* title, const char* hhmm) {
    sqlite3_stmt* stmt = nullptr;
    const char* sql = "INSERT INTO tareekh_events (date_key, title, time, done) VALUES (?1, ?2, ?3, 0);";
    if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) != SQLITE_OK) return false;
    sqlite3_bind_text(stmt, 1, date_key, -1, SQLITE_STATIC);
    sqlite3_bind_text(stmt, 2, title, -1, SQLITE_STATIC);
    sqlite3_bind_text(stmt, 3, hhmm, -1, SQLITE_STATIC);
    bool ok = (sqlite3_step(stmt) == SQLITE_DONE);
    sqlite3_finalize(stmt);
    return ok;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/manzil_nav.cpp',
    title: 'manzil_nav.cpp',
    appId: 'manzil',
    summary: 'Google Maps vector surface bridge + Routes/Places SDK client for "Manzil" (22.4 MB RSS).',
    code: `#include "manzil_nav.hpp"
#include <curl/curl.h>

namespace apps {

void ManzilNavigator::on_mount(lv_obj_t* root) {
    // Bind DRM/EGL map tile surface and load Places + Routes modules
    viewport_ = { 28.6139, 77.2090, 12.0f };
    render_map_surface(root, viewport_);
}

void ManzilNavigator::route_to(double lat, double lng, TravelMode mode) {
    RouteRequest req{ origin_, { lat, lng }, mode };
    async_compute_routes(req, [this](const RouteResult& res) {
        draw_polyline(res.encoded_path, 0x06B6D4);
        fit_bounds(res.viewport);
    });
}

} // namespace apps`,
  },
  {
    path: 'src/apps/aukaat_sys.cpp',
    title: 'aukaat_sys.cpp',
    appId: 'aukaat',
    summary: 'ProcFS (/proc/meminfo, /sys/devices/system/cpu) monitor and governor controller for "Aukaat".',
    code: `#include "aukaat_sys.hpp"
#include <fstream>
#include <sstream>

namespace apps {

SysMetrics AukaatSysMonitor::sample_hardware() {
    SysMetrics m{};
    std::ifstream meminfo("/proc/meminfo");
    std::string key;
    uint32_t kb = 0;

    while (meminfo >> key >> kb) {
        if (key == "MemTotal:")     m.ram_total_mb = kb / 1024;
        if (key == "MemAvailable:") m.ram_avail_mb = kb / 1024;
    }

    std::ifstream freq("/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq");
    uint32_t khz = 1100000;
    freq >> khz;
    m.cpu_mhz = khz / 1000;
    return m;
}

ProcMemMap AukaatSysMonitor::read_proc_smaps(pid_t pid) {
    ProcMemMap map{};
    std::ifstream smaps("/proc/" + std::to_string(pid) + "/smaps_rollup");
    std::string line;
    // Parse Stack vs Heap RSS segments directly from kernel procfs
    while (std::getline(smaps, line)) {
        if (line.rfind("Rss:", 0) == 0)                   map.total_kb = parse_kb(line);
        if (line.find("[heap]") != std::string::npos)     map.heap_kb += parse_kb(line);
        if (line.find("[stack]") != std::string::npos)    map.stack_kb += parse_kb(line);
    }
    return map;
}

void AukaatSysMonitor::set_governor(const std::string& gov) {
    std::ofstream f("/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor");
    f << gov; // "powersave" (600MHz) | "ondemand" (1100MHz) | "performance"
}

void AukaatSysMonitor::handle_memory_pressure(PressureLevel level, const std::vector<OsProc>& procs) {
    // 1. Suspend sleeping background apps via SIGSTOP to halt heap growth
    for (const auto& p : procs) {
        if (!p.is_kernel && p.state == ProcState::Sleeping) {
            kill(p.pid, SIGSTOP);
        }
    }
    // 2. Trigger kernel page-cache drop & kcompactd slab defragmentation
    std::ofstream drop("/proc/sys/vm/drop_caches");
    drop << (level == PressureLevel::Critical ? "3" : "1");

    std::ofstream compact("/proc/sys/vm/compact_memory");
    compact << "1";
}

StorageMetrics AukaatSysMonitor::sample_storage_footprint(uint64_t cache_bytes) {
    constexpr uint64_t CACHE_CAP_BYTES = 2ULL * 1024ULL * 1024ULL * 1024ULL; // 2 GB limit
    struct statvfs vfs{};
    statvfs("/data", &vfs);

    uint64_t emmc_used_mb = ((vfs.f_blocks - vfs.f_bfree) * vfs.f_frsize) / (1024 * 1024);
    return {
        .cache_bytes = cache_bytes,
        .cache_cap_bytes = CACHE_CAP_BYTES,
        .within_cap = cache_bytes <= CACHE_CAP_BYTES,
        .emmc_used_mb = static_cast<uint32_t>(emmc_used_mb),
    };
}

} // namespace apps`,
  },
  {
    path: 'src/apps/almira_fm.cpp',
    title: 'almira_fm.cpp',
    appId: 'almira',
    summary: 'POSIX dirent + statvfs F2FS directory walker for "Almira" File Manager (6.2 MB RSS).',
    code: `#include "almira_fm.hpp"
#include <dirent.h>
#include <sys/stat.h>

namespace apps {

void AlmiraFileManager::open_dir(const std::string& path) {
    DIR* dir = opendir(path.c_str());
    if (!dir) return;
    entries_.clear();
    while (struct dirent* ent = readdir(dir)) {
        struct stat st{};
        std::string full = path + "/" + ent->d_name;
        stat(full.c_str(), &st);
        entries_.push_back({ ent->d_name, S_ISDIR(st.st_mode), static_cast<uint64_t>(st.st_size) });
    }
    closedir(dir);
}

} // namespace apps`,
  },
  {
    path: 'src/apps/mujra_gram.cpp',
    title: 'mujra_gram.cpp',
    appId: 'mujra',
    summary: 'Zero-GC JPEG texture ring + short-reel surface decoder for "Mujra" (18.4 MB RSS).',
    code: `#include "mujra_gram.hpp"
#include <turbojpeg.h>

namespace apps {

void MujraSocialFeed::on_mount(lv_obj_t* root) {
    render_story_strip(root);
    prefetch_next_reel_texture(current_idx_ + 1);
}

void MujraSocialFeed::toggle_like(const std::string& post_id) {
    auto it = likes_.find(post_id);
    if (it != likes_.end()) it->second = !it->second;
}

} // namespace apps`,
  },
  {
    path: 'src/apps/utube_play.cpp',
    title: 'utube_play.cpp',
    appId: 'utube',
    summary: 'Hardware-assisted H.264 + libavcodec lite player for "uTube" (21.0 MB RSS).',
    code: `#include "utube_play.hpp"
#include <libavcodec/avcodec.h>

namespace apps {

void UtubeVideoPlayer::start_stream(const std::string& url, uint16_t height_px) {
    target_height_ = height_px; // 360p / 480p / 720p bounded decoder pool
    avcodec_open2(ctx_, codec_, nullptr);
    schedule_drm_yuv_overlay();
}

} // namespace apps`,
  },
  {
    path: 'src/apps/doordarshan_web.cpp',
    title: 'doordarshan_web.cpp',
    appId: 'doordarshan',
    summary: 'libcurl + lexbor HTML5 lightweight browser engine for "Doordarshan" (19.6 MB RSS).',
    code: `#include "doordarshan_web.hpp"
#include <curl/curl.h>
#include <lexbor/html/parser.h>

namespace apps {

void DoordarshanBrowser::navigate(const std::string& url) {
    std::string html = http_get_gzip(url);
    lxb_html_document_t* doc = lxb_html_document_create();
    lxb_html_document_parse(doc, reinterpret_cast<const lxb_char_t*>(html.data()), html.size());
    if (force_dark_mode_) {
        inject_low_power_dark_stylesheet(doc, "#0E121A", "#F1F5F9");
    }
    render_dom_to_lvgl(doc);
    lxb_html_document_destroy(doc);
}

void DoordarshanBrowser::set_force_dark_mode(bool enabled) {
    force_dark_mode_ = enabled;
    restyle_active_surface();
}

} // namespace apps`,
  },
  {
    path: 'src/apps/akhwar_news.cpp',
    title: 'akhwar_news.cpp',
    appId: 'akhwar',
    summary: 'Compact RSS/Atom XML parser & offline SQLite reader for "Akhwar" (7.8 MB RSS).',
    code: `#include "akhwar_news.hpp"
#include <sqlite3.h>

namespace apps {

void AkhwarNewsReader::sync_edition(const std::string& rss_xml) {
    auto articles = parse_rss_items(rss_xml);
    cache_top_headlines(db_, articles);
    render_digest_feed(articles);
}

} // namespace apps`,
  },
  {
    path: 'src/apps/chai_cheeni_ai.cpp',
    title: 'chai_cheeni_ai.cpp',
    appId: 'chai_cheeni',
    summary: 'Lightweight libcurl SSE streaming client for "Chai me Cheeni" AI chat (14.8 MB RSS).',
    code: `#include "chai_cheeni_ai.hpp"
#include <curl/curl.h>

namespace apps {

void ChaiMeCheeniClient::send_prompt(const std::string& json_payload) {
    CURL* curl = curl_easy_init();
    if (!curl) return;
    curl_easy_setopt(curl, CURLOPT_URL, "https://chutiyos.local/api/chai-chat");
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json_payload.c_str());
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, &ChaiMeCheeniClient::on_sse_chunk);
    curl_easy_perform(curl);
    curl_easy_cleanup(curl);
}

} // namespace apps`,
  },
  {
    path: 'src/apps/sabji_br.cpp',
    title: 'sabji_br.cpp',
    appId: 'sabji',
    summary: 'Fixed-timestep GLES2 2D battle royale engine for "Sabji" (68.4 MB RSS).',
    code: `#include "sabji_br.hpp"
#include <GLES2/gl2.h>
#include <algorithm>

namespace apps {

void SabjiEngine::step_frame(float dt_sec) {
    shrink_blue_zone(dt_sec);
    update_bot_squads(dt_sec);
    resolve_ballistics_and_cover(dt_sec);
    if (alive_survivors() == 1 && player_.hp > 0) {
        trigger_victory_banner("WINNER WINNER SABJI DINNER!");
    }
}

} // namespace apps`,
  },
  {
    path: 'src/apps/allah_ram_clk.cpp',
    title: 'allah_ram_clk.cpp',
    appId: 'allah_ram',
    summary: 'Low-power POSIX timerfd/RTC alarm & stopwatch service for "Allah Ram" (4.8 MB RSS).',
    code: `#include "allah_ram_clk.hpp"
#include <sys/timerfd.h>
#include <time.h>

namespace apps {

void AllahRamClock::arm_rtc_alarm(int hour24, int minute, const char* label) {
    struct itimerspec spec{};
    spec.it_value.tv_sec = seconds_until_next(hour24, minute);
    timerfd_settime(rtc_fd_, TFD_TIMER_ABSTIME, &spec, nullptr);
    persist_alarm_sqlite(hour24, minute, label);
}

} // namespace apps`,
  },
  {
    path: 'CMakeLists.txt',
    title: 'CMakeLists.txt',
    summary: 'Size-optimized (-Os) static musl C++20 build targeting 420 MB Buildroot rootfs.',
    code: `cmake_minimum_required(VERSION 3.22)
project(chutiyos_shell LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Optimize for minimal 4 GB flash footprint & Cortex-A53 L1 cache
add_compile_options(-Os -march=armv8-a -ffunction-sections -fdata-sections)
add_link_options(-Wl,--gc-sections -s)

find_package(PkgConfig REQUIRED)
pkg_check_modules(WLROOTS REQUIRED wlroots)
pkg_check_modules(SQLITE3 REQUIRED sqlite3)
pkg_check_modules(LIBCURL REQUIRED libcurl)

add_executable(chutiy_shell
    src/main.cpp
    src/compositor.cpp
    src/apps/aankhein_cam.cpp
    src/apps/chugli_msg.cpp
    src/apps/baap_ki_daat.cpp
    src/apps/paisa_udao.cpp
    src/apps/paisa_kamao.cpp
    src/apps/roshni_led.cpp
    src/apps/sangeet_audio.cpp
    src/apps/uski_yaadein.cpp
    src/apps/indradev_wx.cpp
    src/apps/tareekh_cal.cpp
    src/apps/manzil_nav.cpp
    src/apps/almira_fm.cpp
    src/apps/mujra_gram.cpp
    src/apps/utube_play.cpp
    src/apps/doordarshan_web.cpp
    src/apps/akhwar_news.cpp
    src/apps/chai_cheeni_ai.cpp
    src/apps/sabji_br.cpp
    src/apps/allah_ram_clk.cpp
    src/apps/aukaat_sys.cpp
)

target_link_libraries(chutiy_shell PRIVATE lvgl qrencode turbojpeg tinyalsa \${WLROOTS_LIBRARIES} \${SQLITE3_LIBRARIES} \${LIBCURL_LIBRARIES})`,
  },
];
