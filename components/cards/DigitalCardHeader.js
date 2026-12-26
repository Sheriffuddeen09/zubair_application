
import { Image, Text, View } from "react-native";

const DigitalCardHeader = () => {
    return (
        <View className="bg-white border-b border-gray-200 px-7 pt-5 pb-5">

            {/* BANK LOGO AND SECURITY STATUS */}
            <View className="flex-row items-center justify-between">
               <Image
                           source={require("../../assets/images/logo.png")}
                           style={{
                               width: 60,
                               height: 60
                           }}
                       />

                <View className="bg-[#EAF0F7] rounded-full px-4 py-2 flex-row items-center">
                    <View className="w-2 h-2 rounded-full bg-green-700 mr-2" />
                    <Text className="text-[#244568] text-[9px] font-bold">
                        CARDS SECURE
                    </Text>
                </View>
            </View>

            {/* PAGE TITLE */}
            <View className="mt-5">
                <Text className="text-[#092C50] text-[15px] font-extrabold">
                    Digital Cards Hub
                </Text>

                <Text className="text-[#718096] text-[10px] leading-5 mt-1">
                    Manage YES BANK Virtual Platinum Debit & Marquee
                    Credit Cards
                </Text>
            </View>

        </View>
    );
};

export default DigitalCardHeader;
