package com.example.mudange;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {

    private WebView myWebView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        // 1. 웹뷰 설정
        myWebView = findViewById(R.id.webview);

        // 혹시 모를 에러 방지 (null 체크)
        if (myWebView != null) {
            WebSettings webSettings = myWebView.getSettings();
            webSettings.setJavaScriptEnabled(true); // 자바스크립트 허용
            myWebView.setWebViewClient(new WebViewClient()); // 새 창 안 뜨게

            // 2. 서버 주소 연결
            // Android emulator에서 로컬 백엔드를 테스트할 때는 10.0.2.2를 사용합니다.
            myWebView.loadUrl("http://10.0.2.2:65025/app");
        }

        // 3. 뒤로가기 버튼 처리 (최신 방식 - 줄 그어지는 경고 없음)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (myWebView != null && myWebView.canGoBack()) {
                    myWebView.goBack(); // 웹페이지 뒤로 가기
                } else {
                    setEnabled(false); // 더 이상 뒤로 갈 곳 없으면
                    getOnBackPressedDispatcher().onBackPressed(); // 앱 종료
                }
            }
        });
    }
}
