#include <ApplicationServices/ApplicationServices.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <signal.h>

static volatile int g_running = 1;

void handle_signal(int sig) {
    (void)sig;
    g_running = 0;
}

int main(int argc, char* argv[]) {
    signal(SIGINT, handle_signal);
    signal(SIGTERM, handle_signal);

    int char_delay_ms = 12;
    int initial_delay_ms = 0;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--check-permission") == 0) {
            Boolean trusted = AXIsProcessTrusted();
            printf("{\"trusted\": %s}\n", trusted ? "true" : "false");
            return trusted ? 0 : 1;
        } else if (strcmp(argv[i], "--delay-ms") == 0 && i + 1 < argc) {
            char_delay_ms = atoi(argv[++i]);
            if (char_delay_ms < 1) char_delay_ms = 1;
        } else if (strcmp(argv[i], "--initial-delay-ms") == 0 && i + 1 < argc) {
            initial_delay_ms = atoi(argv[++i]);
        }
    }

    if (initial_delay_ms > 0) {
        usleep((useconds_t)initial_delay_ms * 1000);
    }

    // Read full stdin
    size_t capacity = 4096;
    size_t length = 0;
    char* buffer = (char*)malloc(capacity);
    if (!buffer) return 2;

    char chunk[1024];
    size_t bytes_read;
    while ((bytes_read = fread(chunk, 1, sizeof(chunk), stdin)) > 0) {
        if (length + bytes_read >= capacity) {
            capacity = (length + bytes_read) * 2;
            char* new_buf = (char*)realloc(buffer, capacity);
            if (!new_buf) {
                free(buffer);
                return 2;
            }
            buffer = new_buf;
        }
        memcpy(buffer + length, chunk, bytes_read);
        length += bytes_read;
    }
    buffer[length] = '\0';

    if (length == 0) {
        free(buffer);
        return 0;
    }

    CGEventSourceRef src = CGEventSourceCreate(kCGEventSourceStateHIDSystemState);
    if (!src) {
        free(buffer);
        return 3;
    }

    const unsigned char* p = (const unsigned char*)buffer;
    const unsigned char* end = p + length;

    while (p < end && g_running) {
        UniChar unicode_chars[2];
        UniCharCount char_count = 0;
        int is_newline = 0;
        int is_tab = 0;

        unsigned char b0 = *p;
        if (b0 == '\r') {
            p++;
            continue; // Skip CR in CRLF
        } else if (b0 == '\n') {
            is_newline = 1;
            p++;
        } else if (b0 == '\t') {
            is_tab = 1;
            p++;
        } else if (b0 < 0x80) {
            unicode_chars[0] = (UniChar)b0;
            char_count = 1;
            p++;
        } else if ((b0 & 0xE0) == 0xC0) { // 2-byte UTF-8
            if (p + 1 < end) {
                unicode_chars[0] = (UniChar)(((b0 & 0x1F) << 6) | (p[1] & 0x3F));
                char_count = 1;
                p += 2;
            } else {
                break;
            }
        } else if ((b0 & 0xF0) == 0xE0) { // 3-byte UTF-8
            if (p + 2 < end) {
                unicode_chars[0] = (UniChar)(((b0 & 0x0F) << 12) | ((p[1] & 0x3F) << 6) | (p[2] & 0x3F));
                char_count = 1;
                p += 3;
            } else {
                break;
            }
        } else if ((b0 & 0xF8) == 0xF0) { // 4-byte UTF-8 (surrogate pair)
            if (p + 3 < end) {
                uint32_t cp = ((b0 & 0x07) << 18) | ((p[1] & 0x3F) << 12) | ((p[2] & 0x3F) << 6) | (p[3] & 0x3F);
                cp -= 0x10000;
                unicode_chars[0] = (UniChar)((cp >> 10) + 0xD800);
                unicode_chars[1] = (UniChar)((cp & 0x3FF) + 0xDC00);
                char_count = 2;
                p += 4;
            } else {
                break;
            }
        } else {
            p++;
            continue;
        }

        if (is_newline) {
            CGEventRef down = CGEventCreateKeyboardEvent(src, 36, true);
            CGEventRef up = CGEventCreateKeyboardEvent(src, 36, false);
            if (down && up) {
                CGEventPost(kCGHIDEventTap, down);
                usleep(2000); // 2ms hold for Return
                CGEventPost(kCGHIDEventTap, up);
                CFRelease(down);
                CFRelease(up);
            }
            usleep((useconds_t)char_delay_ms * 1500); // Slightly more delay on return
        } else if (is_tab) {
            CGEventRef down = CGEventCreateKeyboardEvent(src, 48, true);
            CGEventRef up = CGEventCreateKeyboardEvent(src, 48, false);
            if (down && up) {
                CGEventPost(kCGHIDEventTap, down);
                usleep(2000); // 2ms hold for Tab
                CGEventPost(kCGHIDEventTap, up);
                CFRelease(down);
                CFRelease(up);
            }
            usleep((useconds_t)char_delay_ms * 1000);
        } else if (char_count > 0) {
            CGEventRef down = CGEventCreateKeyboardEvent(src, 0, true);
            CGEventRef up = CGEventCreateKeyboardEvent(src, 0, false);
            if (down && up) {
                CGEventKeyboardSetUnicodeString(down, char_count, unicode_chars);
                CGEventKeyboardSetUnicodeString(up, char_count, unicode_chars);
                CGEventPost(kCGHIDEventTap, down);
                usleep(1500); // 1.5ms hold for character
                CGEventPost(kCGHIDEventTap, up);
                CFRelease(down);
                CFRelease(up);
            }
            usleep((useconds_t)char_delay_ms * 1000);
        }
    }

    CFRelease(src);
    free(buffer);
    return 0;
}
