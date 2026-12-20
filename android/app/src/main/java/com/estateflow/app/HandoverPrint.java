package com.estateflow.app;

import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HandoverPrint")
public class HandoverPrint extends Plugin {
    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager manager = getActivity().getSystemService(PrintManager.class);
                String name = "EstateFlow";
                manager.print(name, getBridge().getWebView().createPrintDocumentAdapter(name),
                    new PrintAttributes.Builder().build());
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Print unavailable");
            }
        });
    }
}
